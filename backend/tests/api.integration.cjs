require('dotenv').config({ quiet: true });
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, createHmac, randomUUID } = require('node:crypto');
const bcrypt = require('bcrypt');
const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

if (process.env.CONFIRM_LOCAL_DB_TESTS !== 'yes' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env.DATABASE_URL ?? 'postgresql://invalid.example').hostname)) {
    throw new Error('Integration tests require CONFIRM_LOCAL_DB_TESTS=yes and a loopback DATABASE_URL for an isolated database');
}

const fixture = randomUUID();
const email = `audit-${fixture}@example.test`;
const mfaEmail = `audit-mfa-${fixture}@example.test`;
const password = 'local-integration-password-123';
process.env.ADMIN_MFA_REQUIRED = 'false';
process.env.ADMIN_MFA_SECRETS = JSON.stringify({ [mfaEmail]: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ' });
const app = require('../dist/app').default;
const { LinkedInService } = require('../dist/infrastructure/services/LinkedInService');
const { env } = require('../dist/config/env');
const { loginRateLimit } = require('../dist/infrastructure/web/middlewares/rateLimits');

const prisma = new PrismaClient();
let server;
let baseUrl;
let token;
let userId;
let originalPasswordHash;
let publishedId;
let draftId;

async function request(path, options = {}) {
    const response = await fetch(`${baseUrl}${path}`, options);
    const body = response.status === 204 ? null : await response.json();
    return { status: response.status, body, headers: response.headers };
}

function loginUser(identity = email, secret = password, otp) {
    return request('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identity, password: secret, otp }),
    });
}

function authenticate(session = token) {
    return { headers: { Authorization: `Bearer ${session}` } };
}

before(async () => {
    const user = await prisma.user.create({
        data: { email, passwordHash: await bcrypt.hash(password, 10), role: 'ADMIN' },
    });
    userId = user.id;
    originalPasswordHash = user.passwordHash;
    await prisma.user.create({ data: { email: mfaEmail, passwordHash: originalPasswordHash, role: 'ADMIN' } });
    const publicSkill = await prisma.skill.create({
        data: { name: `Public ${fixture}`, normalizedName: `public${fixture}`, isPublic: true },
    });
    const privateSkill = await prisma.skill.create({
        data: { name: `Private ${fixture}`, normalizedName: `private${fixture}`, isPublic: false },
    });
    const published = await prisma.project.create({
        data: {
            title: `Published ${fixture}`, description: 'Published project', status: 'PUBLISHED', isPublished: true,
            skills: { create: [{ skillId: publicSkill.id }, { skillId: privateSkill.id }] },
        },
    });
    const draft = await prisma.project.create({
        data: {
            title: `Draft ${fixture}`, description: 'Draft project', status: 'DRAFT', isPublished: false,
            skills: { create: [{ skillId: publicSkill.id }] },
        },
    });
    publishedId = published.id;
    draftId = draft.id;
    await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    const login = await loginUser();
    assert.equal(login.status, 200);
    token = login.body.data.token;
});

after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    await prisma.project.deleteMany({ where: { title: { contains: fixture } } });
    await prisma.skill.deleteMany({ where: { name: { contains: fixture } } });
    await prisma.user.deleteMany({ where: { email: { in: [email, mfaEmail] } } });
    await prisma.$disconnect();
});

test('anonymous registration cannot create an administrator', async () => {
    const result = await request('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'attacker@example.test', password, role: 'ADMIN' }),
    });
    assert.equal(result.status, 401);
});

test('public project responses hide drafts and private skills', async () => {
    const list = await request('/api/projects');
    assert.equal(list.status, 200);
    assert.ok(list.body.data.some(project => project.id === publishedId));
    assert.ok(!list.body.data.some(project => project.id === draftId));
    const published = list.body.data.find(project => project.id === publishedId);
    assert.equal(published.skills.length, 1);
    assert.equal((await request(`/api/projects/${draftId}`)).status, 404);

    const adminList = await request('/api/projects', { headers: { Authorization: `Bearer ${token}` } });
    assert.ok(adminList.body.data.some(project => project.id === draftId));
    assert.equal(adminList.body.data.find(project => project.id === publishedId).skills.length, 2);
});

test('public skills hide private skills and draft relations', async () => {
    const list = await request('/api/skills');
    assert.ok(!list.body.data.some(skill => skill.name === `Private ${fixture}`));
    const publicSkill = list.body.data.find(skill => skill.name === `Public ${fixture}`);
    assert.equal(publicSkill.projects.length, 1);
    assert.equal(publicSkill.projects[0].id, publishedId);
});

function writeHistory(path, data, method = 'PATCH') {
    return request('/api/' + path, {
        method, headers: { ...authenticate().headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
}

test('experience links are atomic, optional and only visible for published active records', async t => {
    const { apiWriteRateLimit } = require('../dist/infrastructure/web/middlewares/rateLimits');
    t.after(() => apiWriteRateLimit.resetKey('127.0.0.1'));
    t.after(() => prisma.experience.deleteMany({ where: { company: fixture } }));
    const project = await prisma.project.create({ data: {
        title: 'Linked ' + fixture, description: 'Example', status: 'PUBLISHED', isPublished: true,
    } });
    const projectId = project.id;
    const link = { projectId, note: 'Public note' };
    const payload = { role: 'Developer', company: fixture, startDate: '2023-01-01T00:00:00Z',
        projectLinks: [link, { projectId: draftId, note: 'Private note' }] };
    const created = await writeHistory('experiences', payload, 'POST');
    assert.equal(created.status, 201);
    const id = created.body.data.id;
    const path = 'experiences/' + id;
    const read = async () => (await request('/api/' + path)).body.data.projects;
    const reverse = async () => (await request('/api/projects/' + projectId)).body.data.experiences;
    assert.equal(created.body.data.projects.length, 2);
    assert.deepEqual(await read(), [{ id: projectId, title: project.title, note: 'Public note' }]);
    assert.deepEqual((await request('/api/experiences')).body.data.find(x => x.id === id).projects, await read());
    assert.equal((await reverse())[0].id, id);
    assert.equal((await reverse())[0].note, link.note);
    assert.equal((await writeHistory(path, { role: 'Senior' })).body.data.projects.length, 2);
    for (const projectLinks of [[link, link], [{ projectId, note: 'x'.repeat(241) }], [{ projectId: 'bad' }]]) {
        assert.equal((await writeHistory(path, { projectLinks })).status, 400);
    }
    const bad = await writeHistory(path, { role: 'Changed', skillIds: [randomUUID()], projectLinks: [] });
    assert.equal(bad.status, 409);
    assert.equal((await reverse())[0].role, 'Senior');
    assert.equal((await writeHistory(path, { projectLinks: [{ projectId: randomUUID() }] })).status, 409);
    await prisma.project.update({ where: { id: projectId }, data: { deletedAt: new Date() } });
    assert.deepEqual(await read(), []);
    assert.equal((await writeHistory('experiences', payload, 'POST')).status, 409);
    assert.equal((await writeHistory(path, { projectLinks: [link] })).status, 200);
    await prisma.project.update({ where: { id: projectId }, data: { deletedAt: null } });
    assert.equal((await read()).length, 1);
    await prisma.experience.update({ where: { id }, data: { deletedAt: new Date() } });
    assert.deepEqual(await reverse(), []);
    await prisma.experience.update({ where: { id }, data: { deletedAt: null } });
    const second = await writeHistory('experiences', { ...payload, role: 'Other' }, 'POST');
    assert.equal(second.status, 201);
    assert.equal((await reverse()).length, 2);
    assert.deepEqual((await writeHistory(path, { projectLinks: [] })).body.data.projects, []);
    assert.equal((await reverse()).length, 1);
    await prisma.project.delete({ where: { id: projectId } });
    assert.equal(await prisma.experienceProject.count({ where: { projectId } }), 0);
    assert.equal(await prisma.experience.count({ where: { company: fixture } }), 2);
});

test('partial edits validate final periods and the database rejects inverted dates', async t => {
    const { apiWriteRateLimit } = require('../dist/infrastructure/web/middlewares/rateLimits');
    t.after(() => apiWriteRateLimit.resetKey('127.0.0.1'));
    const period = { startDate: new Date('2024-02-01'), endDate: new Date('2024-05-01') };
    const later = new Date('2025-01-01');
    for (const [table, data] of [
        ['experience', { role: 'Example', company: fixture }],
        ['education', { degree: 'Example', institution: fixture }],
    ]) {
        const { id } = await prisma[table].create({ data: { ...period, ...data } });
        t.after(() => prisma[table].delete({ where: { id } }));
        const patch = body => writeHistory(table + 's/' + id, body);
        assert.equal((await patch({ startDate: later })).status, 400);
        assert.equal((await patch({ endDate: new Date('2023-01-01') })).status, 400);
        await assert.rejects(prisma[table].update({ where: { id }, data: { startDate: later } }), /valid_period|P2004/);
        assert.equal((await patch({ endDate: period.startDate })).status, 200);
        assert.equal((await patch({ endDate: null })).status, 200);
        assert.equal((await patch({ startDate: later })).status, 200);
    }
});

function writeSkill(path, data, method = 'PATCH') {
    return request('/api/skills' + path, {
        method,
        headers: { ...authenticate().headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
}

test('a failed relation replacement rolls back all three groups and skill fields', async (t) => {
    const startDate = new Date('2026-01-01');
    const experience = await prisma.experience.create({ data: { role: fixture, company: 'Test', startDate } });
    t.after(() => prisma.experience.delete({ where: { id: experience.id } }));
    const education = await prisma.education.create({ data: { degree: fixture, institution: 'Test', startDate } });
    t.after(() => prisma.education.delete({ where: { id: education.id } }));
    const skill = await prisma.skill.create({
        data: {
            name: `Atomic ${fixture}`, normalizedName: `atomic${fixture}`,
            projects: { create: { projectId: publishedId } },
            experiences: { create: { experienceId: experience.id } },
            educations: { create: { educationId: education.id } },
        },
    });
    const path = '/' + skill.id;
    const read = async () => (await request('/api/skills' + path, authenticate())).body.data;
    const before = await read();
    const invalid = { projectIds: [draftId], experienceIds: [], educationIds: [randomUUID()] };
    for (const [url, body] of [
        [path + '/relations', invalid],
        [path, { ...invalid, name: `Changed ${fixture}`, isPublic: false }],
    ]) {
        const result = await writeSkill(url, body);
        assert.deepEqual(await read(), before);
        assert.equal(result.status, 409);
        assert.equal(result.body.code, 'SKILL_RELATION_CONFLICT');
    }
    const replaced = await writeSkill(path + '/relations', { projectIds: [draftId], experienceIds: [], educationIds: [] });
    assert.equal(replaced.status, 200);
    assert.deepEqual(replaced.body.data.projects.map(p => p.id), [draftId]);
    assert.deepEqual(replaced.body.data.experiences, []);
    assert.deepEqual(replaced.body.data.educations, []);
    const restored = await writeSkill(path, { experienceIds: [experience.id], educationIds: [education.id] });
    assert.equal(restored.status, 200);
    assert.deepEqual(restored.body.data.experiences, before.experiences);
    assert.deepEqual(restored.body.data.educations, before.educations);
    assert.deepEqual(restored.body.data.projects, replaced.body.data.projects);
});

test('archived targets keep existing links but cannot receive new links', async () => {
    const project = await prisma.project.create({
        data: { title: `Archived ${fixture}`, description: 'Test', deletedAt: new Date() },
    });
    const skill = await prisma.skill.create({
        data: {
            name: `Archived ${fixture}`, normalizedName: `archived${fixture}`,
            projects: { create: { projectId: project.id } },
        },
    });
    const path = '/' + skill.id + '/relations';
    const kept = await writeSkill(path, { projectIds: [publishedId, project.id] });
    assert.equal(kept.status, 200);
    assert.deepEqual(kept.body.data.projects.map(p => p.id).sort(), [publishedId, project.id].sort());
    const rejected = await writeSkill('', { name: `New ${fixture}`, projectIds: [project.id] }, 'POST');
    assert.equal(rejected.status, 409);
    assert.equal(rejected.body.code, 'SKILL_RELATION_CONFLICT');
});

test('creating a skill with a missing reference leaves no partial skill', async () => {
    const name = `Missing ${fixture}`;
    const result = await writeSkill('', { name, projectIds: [publishedId, randomUUID()] }, 'POST');
    assert.equal(result.status, 409);
    assert.equal(await prisma.skill.count({ where: { name } }), 0);
});

test('skill writes preserve omitted groups, deduplicate IDs and clear explicit empty arrays', async () => {
    const created = await writeSkill('', {
        name: `Partial ${fixture}`, projectIds: [publishedId, publishedId],
    }, 'POST');
    assert.equal(created.status, 201);
    const path = '/' + created.body.data.id;
    assert.deepEqual(created.body.data.projects.map(p => p.id), [publishedId]);
    const renamed = await writeSkill(path, { name: `Renamed ${fixture}` });
    assert.equal(renamed.status, 200);
    assert.deepEqual(renamed.body.data.projects.map(p => p.id), [publishedId]);
    const edited = await writeSkill(path, { isPublic: false, projectIds: [draftId] });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.data.isPublic, false);
    assert.deepEqual(edited.body.data.projects.map(p => p.id), [draftId]);
    const partial = await writeSkill(path + '/relations', { educationIds: [] });
    assert.equal(partial.status, 200);
    assert.deepEqual(partial.body.data.projects.map(p => p.id), [draftId]);
    const cleared = await writeSkill(path + '/relations', { projectIds: [] });
    assert.equal(cleared.status, 200);
    assert.deepEqual(cleared.body.data.projects, []);
});

test('relations validate the skill ID and body before writing and require an active skill', async () => {
    const skill = await prisma.skill.create({
        data: { name: `Validation ${fixture}`, normalizedName: `validation${fixture}`, projects: { create: { projectId: publishedId } } },
    });
    const path = '/' + skill.id + '/relations';
    for (const body of [{}, { projectIds: null }, { projectIds: 'bad' }, { projectIds: [], educationIds: ['bad'] }, { projectIds: [], name: 'bad' }]) {
        assert.equal((await writeSkill(path, body)).status, 400);
    }
    assert.equal((await writeSkill('/invalid/relations', { projectIds: [] })).status, 400);
    await prisma.skill.update({ where: { id: skill.id }, data: { deletedAt: new Date() } });
    assert.equal((await writeSkill(path, { projectIds: [] })).status, 404);
    assert.equal(await prisma.projectSkill.count({ where: { skillId: skill.id, projectId: publishedId } }), 1);
});

test('trash requires administrator access', async () => {
    assert.equal((await request('/api/projects?deleted=true')).status, 403);
    assert.equal((await request('/api/projects?deleted=true', {
        headers: { Authorization: `Bearer ${token}` },
    })).status, 200);
});

test('a role change permanently revokes previously issued sessions', async () => {
    const previous = token;
    await prisma.user.update({ where: { id: userId }, data: { role: 'BASIC' } });
    try {
        const result = await request('/api/projects?deleted=true', {
            headers: { Authorization: `Bearer ${token}` },
        });
        assert.equal(result.status, 401);
    } finally {
        await prisma.user.update({ where: { id: userId }, data: { role: 'ADMIN' } });
    }
    assert.equal((await request('/api/auth/me', authenticate(previous))).status, 401);
    const login = await loginUser();
    assert.equal(login.status, 200);
    token = login.body.data.token;
});

test('password rotation revokes existing tokens immediately', async () => {
    const previous = token;
    await prisma.user.update({
        where: { id: userId }, data: { passwordHash: await bcrypt.hash('another-local-password-456', 10) },
    });
    try {
        const result = await request('/api/projects?deleted=true', {
            headers: { Authorization: `Bearer ${token}` },
        });
        assert.equal(result.status, 401);
    } finally {
        await prisma.user.update({ where: { id: userId }, data: { passwordHash: originalPasswordHash } });
    }
    assert.equal((await request('/api/auth/me', authenticate(previous))).status, 401);
    const login = await loginUser();
    assert.equal(login.status, 200);
    token = login.body.data.token;
});

test('session credentials are hashed in storage, expire and revoke at logout', async () => {
    const login = await loginUser();
    assert.equal(login.status, 200);
    assert.match(login.headers.get('cache-control') ?? '', /no-store/);
    const { user, token: session, expiresAt } = login.body.data;
    assert.deepEqual(user, { id: userId, email, role: 'ADMIN' });
    assert.ok(Date.parse(expiresAt) > Date.now());
    const tokenHash = createHash('sha256').update(session).digest('hex');
    assert.ok(await prisma.authSession.findUnique({ where: { tokenHash } }));
    assert.equal(await prisma.authSession.findUnique({ where: { tokenHash: session } }), null);
    assert.equal((await request('/api/auth/me', authenticate(session))).status, 200);
    assert.equal((await request('/api/auth/logout', { ...authenticate(session), method: 'POST' })).status, 204);
    assert.equal((await request('/api/auth/me', authenticate(session))).status, 401);

    const expired = (await loginUser()).body.data.token;
    await prisma.authSession.update({
        where: { tokenHash: createHash('sha256').update(expired).digest('hex') },
        data: { expiresAt: new Date(0) },
    });
    assert.equal((await request('/api/auth/me', authenticate(expired))).status, 401);
});

test('MFA requires correct password and a fresh authenticator code', async () => {
    const badPassword = await loginUser(mfaEmail, 'wrong');
    assert.equal(badPassword.status, 401);
    assert.equal(badPassword.body.code, undefined);
    const challenge = await loginUser(mfaEmail);
    assert.equal(challenge.status, 401);
    assert.equal(challenge.body.code, 'MFA_REQUIRED');
    assert.equal(challenge.body.data, undefined);

    // Independent generation for the fixture's RFC 6238 text key.
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
    const mac = createHmac('sha1', '12345678901234567890').update(counter).digest();
    const otp = ((mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
    const results = await Promise.all([loginUser(mfaEmail, password, otp), loginUser(mfaEmail, password, otp)]);
    assert.deepEqual(results.map(result => result.status).sort(), [200, 401]);
    assert.equal(results.find(result => result.status === 401).body.code, 'MFA_INVALID');
});

test('enforcing MFA rejects sessions and logins for an unenrolled administrator', async () => {
    env.ADMIN_MFA_REQUIRED = true;
    try {
        const login = await loginUser();
        assert.equal(login.status, 401);
        assert.equal(login.body.code, 'MFA_NOT_CONFIGURED');
        assert.equal((await request('/api/auth/me', authenticate())).status, 401);
    } finally {
        env.ADMIN_MFA_REQUIRED = false;
    }
});

test('validated project creation drops unexpected fields', async () => {
    const injectedId = randomUUID();
    const result = await request('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: `Injected ${fixture}`, description: 'Test', isPublished: false, id: injectedId }),
    });
    assert.equal(result.status, 201);
    assert.notEqual(result.body.data.id, injectedId);
});

test('project galleryUrls validates local /projects assets, deduplicates, and rejects unsafe paths', async () => {
    const valid = await request('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
            title: `Gallery ${fixture}`,
            description: 'Multi-image gallery test',
            imageUrl: '/projects/eclipttica-crm/01-agentes-ia.webp',
            galleryUrls: [
                '/projects/eclipttica-crm/01-agentes-ia.webp',
                '/projects/eclipttica-crm/02-agente-metricas-runs.webp',
                '/projects/eclipttica-crm/01-agentes-ia.webp',
            ],
            isPublished: true,
        }),
    });
    assert.equal(valid.status, 201);
    assert.deepEqual(valid.body.data.galleryUrls, [
        '/projects/eclipttica-crm/01-agentes-ia.webp',
        '/projects/eclipttica-crm/02-agente-metricas-runs.webp',
    ]);

    const detail = await request(`/api/projects/${valid.body.data.id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.galleryUrls.length, 2);

    // Hide cover image via hiddenGalleryUrls: public omits hidden & falls back to first visible, admin sees full lists
    const hideCover = await request(`/api/projects/${valid.body.data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
            hiddenGalleryUrls: ['/projects/eclipttica-crm/01-agentes-ia.webp'],
        }),
    });
    assert.equal(hideCover.status, 200);
    assert.deepEqual(hideCover.body.data.hiddenGalleryUrls, ['/projects/eclipttica-crm/01-agentes-ia.webp']);

    const publicAfterHide = await request(`/api/projects/${valid.body.data.id}`);
    assert.equal(publicAfterHide.status, 200);
    assert.equal(publicAfterHide.body.data.imageUrl, '/projects/eclipttica-crm/02-agente-metricas-runs.webp');
    assert.deepEqual(publicAfterHide.body.data.galleryUrls, ['/projects/eclipttica-crm/02-agente-metricas-runs.webp']);
    assert.equal(publicAfterHide.body.data.hiddenGalleryUrls, undefined);

    const adminAfterHide = await request(`/api/projects/${valid.body.data.id}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(adminAfterHide.status, 200);
    assert.equal(adminAfterHide.body.data.galleryUrls.length, 2);
    assert.deepEqual(adminAfterHide.body.data.hiddenGalleryUrls, ['/projects/eclipttica-crm/01-agentes-ia.webp']);

    const traversal = await request('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
            title: `BadGallery ${fixture}`,
            description: 'Traversal test',
            galleryUrls: ['/projects/../etc/passwd.webp'],
            isPublished: false,
        }),
    });
    assert.equal(traversal.status, 400);

    const jsScheme = await request('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
            title: `BadScheme ${fixture}`,
            description: 'Scheme test',
            imageUrl: 'javascript:alert(1)',
            isPublished: false,
        }),
    });
    assert.equal(jsScheme.status, 400);
});

test('project 4-state lifecycle (DRAFT, PUBLISHED, FEATURED, PRIMARY) syncs flags, enforces unique PRIMARY, and orders properly', async () => {
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
    const priorPrimary = await prisma.project.findFirst({ where: { status: 'PRIMARY', deletedAt: null }, select: { id: true } });

    try {
        const p1 = await request('/api/projects', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ title: `StatusPub ${fixture}`, description: 'Catalog only', status: 'PUBLISHED' }),
        });
        assert.equal(p1.status, 201);
        assert.equal(p1.body.data.status, 'PUBLISHED');
        assert.equal(p1.body.data.isPublished, true);
        assert.equal(p1.body.data.isFeatured, false);

        const p2 = await request('/api/projects', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ title: `StatusFeat ${fixture}`, description: 'Home featured', status: 'FEATURED' }),
        });
        assert.equal(p2.status, 201);
        assert.equal(p2.body.data.status, 'FEATURED');
        assert.equal(p2.body.data.isPublished, true);
        assert.equal(p2.body.data.isFeatured, false);

        const p3 = await request('/api/projects', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ title: `StatusPrimA ${fixture}`, description: 'First primary', status: 'PRIMARY' }),
        });
        assert.equal(p3.status, 201);
        assert.equal(p3.body.data.status, 'PRIMARY');
        assert.equal(p3.body.data.isFeatured, true);

        // Promoting p2 to PRIMARY automatically demotes p3 to FEATURED (not DRAFT or PUBLISHED)
        const promoted = await request(`/api/projects/${p2.body.data.id}`, {
            method: 'PATCH',
            headers: authHeaders,
            body: JSON.stringify({ status: 'PRIMARY' }),
        });
        assert.equal(promoted.status, 200);
        assert.equal(promoted.body.data.status, 'PRIMARY');
        assert.equal(promoted.body.data.isFeatured, true);

        const previousPrimary = await request(`/api/projects/${p3.body.data.id}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        assert.equal(previousPrimary.status, 200);
        assert.equal(previousPrimary.body.data.status, 'FEATURED');
        assert.equal(previousPrimary.body.data.isFeatured, false);

        // Public list includes PRIMARY, FEATURED, PUBLISHED ordered PRIMARY -> FEATURED -> PUBLISHED
        const publicList = await request('/api/projects');
        const fixtureIds = publicList.body.data
            .filter((p) => p.title.includes(`Status`) && p.title.includes(fixture))
            .map((p) => p.status);
        assert.deepEqual(fixtureIds, ['PRIMARY', 'FEATURED', 'PUBLISHED']);

        // Demoting to DRAFT hides it from public list
        const demoted = await request(`/api/projects/${p2.body.data.id}`, {
            method: 'PATCH',
            headers: authHeaders,
            body: JSON.stringify({ status: 'DRAFT' }),
        });
        assert.equal(demoted.status, 200);
        assert.equal(demoted.body.data.status, 'DRAFT');
        assert.equal(demoted.body.data.isPublished, false);
        assert.equal(demoted.body.data.isFeatured, false);
        assert.equal((await request(`/api/projects/${p2.body.data.id}`)).status, 404);
    } finally {
        if (priorPrimary) {
            await prisma.project.update({ where: { id: priorPrimary.id }, data: { status: 'PRIMARY', isFeatured: true, isPublished: true } });
        }
    }
});

test('LinkedIn pagination fetches every page before returning data', async () => {
    const originalGet = axios.get;
    const originalToken = env.LINKEDIN_API_TOKEN;
    const pages = [];
    env.LINKEDIN_API_TOKEN = 'local-test-key';
    axios.get = async (_url, options) => {
        pages.push(options.params.page);
        return { status: 200, data: { success: true, data: [{ title: `Item ${options.params.page}`, company: { name: "Company" }, date: { start: "2023" } }], has_more: options.params.page === 1 } };
    };
    try {
        const items = await new LinkedInService().fetch('experiences', 'test-urn');
        assert.deepEqual(pages, [1, 2]);
        assert.equal(items.records.length, 2);
    } finally {
        axios.get = originalGet;
        env.LINKEDIN_API_TOKEN = originalToken;
    }
});

test('LinkedIn incomplete responses do not become empty successful syncs', async () => {
    const originalGet = axios.get;
    const originalToken = env.LINKEDIN_API_TOKEN;
    env.LINKEDIN_API_TOKEN = 'local-test-key';
    axios.get = async () => ({ status: 202, data: { success: false, message: 'Processing' } });
    try {
        await assert.rejects(new LinkedInService().fetch('experiences', 'test-urn'), /no entregó todos los datos de experiencias/);
    } finally {
        axios.get = originalGet;
        env.LINKEDIN_API_TOKEN = originalToken;
    }
});

test('contact validation rejects oversized messages', async () => {
    const result = await request('/api/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            senderName: 'Audit', senderEmail: 'audit@example.test', subject: 'Question',
            content: 'x'.repeat(1001),
        }),
    });
    assert.equal(result.status, 400);
});

test('login rate limit buckets case variants of the same account', async () => {
    loginRateLimit.resetKey('127.0.0.1');
    const account = `not-enrolled-${fixture}@example.test`;
    for (let attempt = 0; attempt < 6; attempt++) {
        const result = await loginUser(attempt % 2 === 0 ? account : account.toUpperCase(), 'wrong');
        assert.equal(result.status, 401);
    }
    assert.equal((await loginUser(account, 'wrong')).status, 429);
    assert.equal((await loginUser(`different-${fixture}@example.test`, 'wrong')).status, 401);
});

test('login IP rate limit blocks repeated attempts across accounts', async () => {
    loginRateLimit.resetKey('127.0.0.1');
    let lastStatus = 0;
    for (let attempt = 0; attempt < 11; attempt++) {
        const result = await loginUser(`nobody-${attempt}-${fixture}@example.test`, 'wrong');
        lastStatus = result.status;
    }
    assert.equal(lastStatus, 429);
});
