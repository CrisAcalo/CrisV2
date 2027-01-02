const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');

const url = new URL(process.env.DATABASE_URL ?? 'http://invalid');
assert.ok(process.env.CONFIRM_LOCAL_DB_TESTS === 'yes' && url.protocol === 'postgresql:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.pathname.endsWith('_test'),
    'Population tests require an isolated loopback _test database and CONFIRM_LOCAL_DB_TESTS=yes');

// Use a unique schema so the real catalog never collides with existing test fixtures.
const schema = 'population_' + randomUUID().replaceAll('-', '');
url.searchParams.set('schema', schema);
const db = new PrismaClient({ datasourceUrl: url.href });
require('ts-node/register');
const { populatePortfolio, validateCatalog } = require('../scripts/populate-portfolio-projects.ts');
const run = (options = {}) => populatePortfolio(db, { apply: true, publishNew: false, removeDemo: false, ...options });
const ordered = { orderBy: { id: 'asc' } };
const snapshot = async () => ({
    projects: await db.project.findMany({ ...ordered, include: { skills: { orderBy: { skillId: 'asc' } } } }),
    skills: await db.skill.findMany(ordered),
    imports: await db.portfolioProjectImport.findMany({ orderBy: { slug: 'asc' } }),
});

before(() => {
    const cli = path.resolve(path.dirname(require.resolve('prisma/package.json')), require('prisma/package.json').bin.prisma);
    execFileSync(process.execPath, [cli, 'db', 'push', '--skip-generate'], {
        env: { ...process.env, DATABASE_URL: url.href },
    });
});

beforeEach(async () => {
    const [row] = await db.$queryRaw`SELECT current_schema()::text AS name`;
    assert.equal(row.name, schema);
    await db.portfolioProjectImport.deleteMany();
    await db.project.deleteMany();
    await db.skill.deleteMany();
});

after(async () => {
    try {
        await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
        await db.$disconnect();
    }
});

test('dry run predicts the first load without writing and defaults to private drafts', async () => {
    assert.deepEqual(validateCatalog(), { projects: 14, images: 86 });
    const before = await snapshot();
    const preview = await run({ apply: false });
    assert.deepEqual(await snapshot(), before);
    assert.equal(preview.create.length, 14);
    assert.deepEqual(await run(), preview);
    assert.equal(await db.project.count({ where: { status: 'DRAFT', isPublished: false } }), 14);
    assert.equal(await db.skill.count({ where: { isPublic: true } }), 0);
    assert.equal(await db.portfolioProjectImport.count(), 14);
});

test('a rerun preserves edits, relationships, visibility, trash and permanent deletions', async () => {
    await run({ publishNew: true });
    assert.equal(await db.project.count({ where: { status: 'PRIMARY', isFeatured: true } }), 1);
    const [edited, archived, deleted] = await db.project.findMany({ where: { status: 'FEATURED' }, take: 3 });
    await db.project.update({
        where: { id: edited.id },
        data: {
            title: 'Renamed', description: 'Manual edit', imageUrl: null, galleryUrls: [],
            hiddenGalleryUrls: [], createdAt: new Date(), repoUrl: null, skills: { deleteMany: {} },
            caseStudy: { problem: 'Edited' }, status: 'DRAFT', isPublished: false,
        },
    });
    await db.project.update({
        where: { id: archived.id }, data: { deletedAt: new Date(), hiddenGalleryUrls: archived.galleryUrls },
    });
    await db.project.delete({ where: { id: deleted.id } });
    await db.skill.update({ where: { normalizedName: 'typescript' }, data: { isPublic: false } });
    const saved = await snapshot();
    const result = await run({ publishNew: true });
    assert.equal(result.keep.length, 13);
    assert.equal(result.removed.length, 1);
    assert.equal(result.create.length, 0);
    assert.deepEqual(await snapshot(), saved);
});

test('legacy imports are linked without resetting content, hidden skills or the current primary', async () => {
    const legacy = await db.project.create({ data: {
        title: 'Renamed legacy project', description: 'Manual', deletedAt: new Date(),
        galleryUrls: ['/projects/menta/01-resumen-cinta.webp'],
    } });
    const primary = await db.project.create({ data: {
        title: 'Custom', description: 'Manual', status: 'PRIMARY', isPublished: true, isFeatured: true,
    } });
    const hidden = await db.skill.create({ data: { name: 'TypeScript', normalizedName: 'typescript', isPublic: false } });
    const archived = await db.skill.create({ data: {
        name: 'PHP', normalizedName: 'php', isFromLinkedIn: true, deletedAt: new Date(),
    } });
    const preview = await run({ publishNew: true, apply: false });
    assert.deepEqual(preview.link, [{ slug: 'menta', projectId: legacy.id }]);
    assert.deepEqual(preview.keepHiddenSkills, ['typescript']);
    assert.deepEqual(preview.skipArchivedSkills, ['php']);
    assert.deepEqual(await run({ publishNew: true }), preview);
    for (const row of [legacy, primary]) assert.deepEqual(await db.project.findUnique({ where: { id: row.id } }), row);
    for (const row of [hidden, archived]) assert.deepEqual(await db.skill.findUnique({ where: { id: row.id } }), row);
    assert.equal(await db.projectSkill.count({ where: { skillId: archived.id } }), 0);
    assert.ok(await db.projectSkill.count({ where: { skillId: hidden.id } }) > 0);
    assert.equal(await db.project.count({ where: { status: 'PRIMARY' } }), 1);
});

test('ambiguous legacy matches block the entire load', async () => {
    await db.project.createMany({ data: ['A', 'B'].map(title => ({
        title, description: 'Test', imageUrl: '/projects/relevo/01-panel-agentes-paralelo.webp',
    })) });
    const saved = await snapshot();
    await assert.rejects(run(), /ambigua para relevo/);
    assert.deepEqual(await snapshot(), saved);
});

test('demo cleanup archives only untracked demos and leaves renamed imports alone', async () => {
    await run();
    const { projectId } = await db.portfolioProjectImport.findUniqueOrThrow({ where: { slug: 'menta' } });
    const renamed = await db.project.update({ where: { id: projectId }, data: { title: 'Demo · renamed import' } });
    const demo = await db.project.create({ data: {
        title: 'Demo · placeholder', description: 'Local', status: 'PRIMARY', isFeatured: true, isPublished: true,
    } });
    assert.deepEqual((await run()).archiveDemos, []);
    const preview = await run({ removeDemo: true, apply: false });
    assert.deepEqual(preview.archiveDemos, [demo.id]);
    assert.deepEqual(await run({ removeDemo: true }), preview);
    assert.deepEqual(await db.project.findUnique({ where: { id: projectId } }), renamed);
    const archived = await db.project.findUniqueOrThrow({ where: { id: demo.id } });
    assert.ok(archived.deletedAt);
    assert.equal(archived.isPublished, false);
    assert.equal(archived.isFeatured, false);
    assert.deepEqual((await run({ removeDemo: true })).archiveDemos, []);
});

test('a failure on the last import rolls back skills, links, new projects and demo cleanup', async () => {
    await db.project.create({ data: { title: 'Demo · local', description: 'Placeholder' } });
    await db.project.create({ data: { title: 'Existing', description: 'Legacy', createdAt: new Date('2026-06-20T18:00:00Z') } });
    const saved = await snapshot();
    const preview = await run({ removeDemo: true, apply: false });
    assert.equal(preview.link.length, 1);
    assert.equal(preview.archiveDemos.length, 1);
    await db.$executeRaw`ALTER TABLE "PortfolioProjectImport" ADD CONSTRAINT "reject_last" CHECK ("slug" <> 'menta')`;
    try {
        await assert.rejects(run({ removeDemo: true }), /reject_last/);
        assert.deepEqual(await snapshot(), saved);
    } finally {
        await db.$executeRaw`ALTER TABLE "PortfolioProjectImport" DROP CONSTRAINT "reject_last"`;
    }
});
