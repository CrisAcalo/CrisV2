const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const axios = require('axios');

const url = new URL(process.env.DATABASE_URL ?? 'http://invalid');
assert.ok(process.env.CONFIRM_LOCAL_DB_TESTS === 'yes' && url.protocol === 'postgresql:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.pathname.endsWith('_test'),
    'LinkedIn tests require an isolated loopback _test database and CONFIRM_LOCAL_DB_TESTS=yes');

// Use a unique schema so the imported data never collides with existing test fixtures.
const schema = 'linkedin_' + randomUUID().replaceAll('-', '');
url.searchParams.set('schema', schema);
process.env.DATABASE_URL = url.href;
process.env.ADMIN_MFA_REQUIRED = 'false';
process.env.ADMIN_MFA_SECRETS = '{}';
process.env.LINKEDIN_API_TOKEN = 'mock-only';
const app = require('../dist/app').default;
const { prisma: db } = require('../dist/infrastructure/database/prisma/client');
const { LinkedInService } = require('../dist/infrastructure/services/LinkedInService');
const { SyncLinkedInDataUseCase } = require('../dist/application/use-cases/SyncLinkedInDataUseCase');
const { PrismaLinkedInSyncRepository } = require('../dist/infrastructure/database/prisma/PrismaLinkedInSyncRepository');
const original = axios.get;
const urn = 'test-profile';
const credentials = { email: 'import@example.test', password: 'local-password-for-fixtures' };
let server, origin, token, other;
let calls = 0;
let rows = [];
const provider = async () => {
    calls++;
    return { status: 200, data: { success: true, data: rows, has_more: false } };
};

async function post(path, body, auth = token) {
    const res = await fetch(origin + '/api/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + auth },
        body: JSON.stringify(body),
    });
    const { data, message } = await res.json();
    return { status: res.status, data, message };
}
const preview = section => post('admin/linkedin/preview/' + section);
const confirm = (section, previewId, selections, session) =>
    post('admin/linkedin/sync/' + section, { previewId, selections }, session);
const create = { index: 0, target: 'create' };

before(async () => {
    const cli = path.resolve(path.dirname(require.resolve('prisma/package.json')), require('prisma/package.json').bin.prisma);
    execFileSync(process.execPath, [cli, 'db', 'push', '--skip-generate']);
    const [row] = await db.$queryRaw`SELECT current_schema()::text AS name`;
    assert.equal(row.name, schema);
    await db.systemConfiguration.create({ data: { id: 'default', linkedInUrn: urn } });
    await db.user.create({ data: {
        email: credentials.email, passwordHash: await require('bcrypt').hash(credentials.password, 10), role: 'ADMIN',
    } });
    axios.get = provider;
    await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
    origin = 'http://127.0.0.1:' + server.address().port;
    token = (await post('auth/login', credentials)).data.token;
    other = (await post('auth/login', credentials)).data.token;
});

after(async () => {
    axios.get = original;
    server?.close();
    try {
        await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
        await db.$disconnect();
    }
});

test('preview never writes, confirmation binds trash and publishes only selected rows with one provider call', async () => {
    const base = { role: 'Engineer', company: 'Org', startDate: new Date('2022-01-01') };
    const manual = await db.experience.create({ data: base });
    const archived = await db.experience.create({ data: {
        ...base, isImportedFromLinkedIn: true, deletedAt: new Date(), description: 'Editorial',
    } });
    await db.skill.create({ data: { name: 'Old', normalizedName: 'old', deletedAt: new Date() } });
    const job = { title: 'Engineer', company: { name: 'Org' }, date: { start: 'Jan 2022' } };
    rows = [job, job, { ...job, id: 23, title: 'Lead', skills: ['Old', 'Node.js', 'nodejs'] },
        { ...job, title: 'Skip' }, { ...job, date: {} }, { ...job, date: { start: '2026-02-30' } },
        { ...job, date: { start: '2026', end: '2025' } }];
    const { data, status } = await preview('experiences');
    assert.equal(status, 200);
    assert.equal(data.warnings.length, 4);
    assert.equal(data.items.length, 3);
    assert.equal(data.items[0].suggestedId, archived.id);
    assert.equal(data.targets.length, 1);
    assert.equal(data.targets[0].archived, true);
    assert.equal(await db.experience.count(), 2);
    assert.equal(await db.linkedInImport.count(), 0);
    const link = { index: 0, target: archived.id };
    const send = choices => confirm('experiences', data.previewId, choices);
    assert.equal((await post('admin/linkedin/sync/experiences')).status, 400);
    assert.equal((await confirm('experiences', data.previewId, [link], other)).status, 409);
    assert.equal((await confirm('educations', data.previewId, [link])).status, 409);
    for (const invalid of [[], [link, link], [link, { ...link, index: 1 }], [{ ...link, target: manual.id }],
        [{ ...create, index: 9 }], [{ ...create, title: 'Changed' }]]) {
        assert.equal((await send(invalid)).status, 400);
    }
    assert.deepEqual((await send([link, { ...create, index: 1 }])).data, { created: 1, linked: 1 });
    assert.equal((await send([link])).status, 409);
    assert.equal(calls, 1);
    assert.deepEqual(await db.experience.findUnique({ where: { id: archived.id } }), archived);
    assert.deepEqual(await db.experience.findUnique({ where: { id: manual.id } }), manual);
    assert.equal(await db.experience.count(), 3);
    const lead = await db.experience.findFirstOrThrow({ where: { role: 'Lead' }, include: { skills: { include: { skill: true } } } });
    assert.equal(lead.skills.length, 1);
    assert.equal(lead.skills[0].skill.isPublic, false);
    const edited = await db.experience.update({ where: { id: lead.id }, data: { role: 'Edited', deletedAt: new Date() } });
    rows = [job, { ...job, title: 'Changed at provider', id: 23 }];
    const again = await preview('experiences');
    assert.deepEqual(again.data.items.map(row => row.known), [true, true]);
    assert.equal((await confirm('experiences', again.data.previewId, [create])).status, 400);
    assert.deepEqual(await db.experience.findUnique({ where: { id: lead.id } }), edited);
});

test('a certificate stays deleted after permanent removal and invalid URLs are skipped', async () => {
    const certificate = { title: 'Title', authority: 'Org', issued_at: '2023-02' };
    rows = [certificate, { ...certificate, credential_url: 'javascript:void(0)' }];
    const { data } = await preview('certificates');
    assert.equal(data.warnings.length, 1);
    assert.equal((await confirm('certificates', data.previewId, [create])).status, 200);
    await db.certificate.deleteMany();
    assert.equal((await preview('certificates')).data.items[0].known, true);
    assert.equal(await db.certificate.count(), 0);
});

test('different degrees at the same school remain distinct even with a shared provider id', async () => {
    const school = { id: '15099024', school: 'University', date: { start: 'Feb 2025' }, skills: [] };
    rows = [{ ...school, degree: 'First degree' }, { ...school, degree: 'Second degree' }];
    const { data } = await preview('educations');
    assert.deepEqual(data.items.map(row => row.title), ['First degree', 'Second degree']);
    assert.deepEqual(data.warnings, []);
    assert.equal(await db.education.count(), 0);
});

test('changed profile rejects a preview and competing education imports roll back all rows', async () => {
    rows = [{ school: 'School', degree: 'Degree', date: { start: '2020', end: 'Present' } }];
    const old = await preview('educations');
    const update = linkedInUrn => db.systemConfiguration.update({ where: { id: 'default' }, data: { linkedInUrn } });
    await update('another');
    assert.equal((await confirm('educations', old.data.previewId, [create])).status, 409);
    await update(urn);
    const a = await preview('educations');
    rows.push({ ...rows[0], school: 'Other school', skills: ['RolledBack'] });
    const b = await post('admin/linkedin/preview/educations', undefined, other);
    assert.equal((await confirm('educations', a.data.previewId, [create])).status, 200);
    assert.equal((await confirm('educations', b.data.previewId, [create, { ...create, index: 1 }], other)).status, 409);
    assert.equal(await db.education.count(), 1);
    assert.equal(await db.skill.count({ where: { normalizedName: 'rolledback' } }), 0);
});

test('expired and superseded previews require a fresh review', async t => {
    const sync = new SyncLinkedInDataUseCase(new LinkedInService(), new PrismaLinkedInSyncRepository(), {
        getConfig: async () => ({ linkedInUrn: urn }),
    });
    const first = await sync.preview('session', 'educations');
    const second = await sync.preview('session', 'educations');
    const save = p => sync.confirm('session', 'educations', p.previewId, [create]);
    await assert.rejects(save(first), { statusCode: 409 });
    const now = Date.now();
    t.mock.method(Date, 'now', () => now + 601000);
    await assert.rejects(save(second), { statusCode: 409 });
});

test('quota exhaustion and partial pagination stop the preview without retries or writes', async () => {
    const before = await db.linkedInImport.count();
    let count = 0;
    try {
        axios.get = async () => { count++; throw { isAxiosError: true, response: { status: 429 } }; };
        assert.match((await preview('experiences')).message, /límite/);
        assert.equal(count, 1);
        axios.get = async () => { count++; throw { isAxiosError: true, response: { status: 500 } }; };
        assert.match((await preview('experiences')).message, /proveedor de LinkedIn falló/);
        axios.get = async () => { count++; throw { isAxiosError: true, code: 'ECONNABORTED' }; };
        assert.match((await preview('experiences')).message, /tardó demasiado/);
        assert.equal(count, 3);
        axios.get = async () => ({
            status: 200, headers: { 'x-ratelimit-requests-remaining': '0' },
            data: { success: true, data: [{}], has_more: true },
        });
        assert.match((await preview('experiences')).message, /Cuota agotada/);
        axios.get = async () => ({ status: 200, data: { success: true, data: [], has_more: 'true' } });
        assert.equal((await preview('experiences')).status, 400);
        axios.get = async () => ({ status: 200, data: { success: true, data: Array(201).fill({}) } });
        assert.equal((await preview('experiences')).status, 400);
        assert.equal(await db.linkedInImport.count(), before);
    } finally {
        axios.get = provider;
    }
});
