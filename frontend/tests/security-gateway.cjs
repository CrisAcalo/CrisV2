const assert = require('node:assert/strict');
const { test } = require('node:test');

const fixtureOrigin = new URL(process.env.GATEWAY_TEST_ORIGIN ?? 'http://invalid.example');
assert.ok(process.env.CONFIRM_LOCAL_DB_TESTS === 'yes'
    && fixtureOrigin.protocol === 'http:'
    && ['localhost', '127.0.0.1', '[::1]'].includes(fixtureOrigin.hostname),
'Gateway integration checks require an isolated local test app');

const credentials = {
    email: process.env.GATEWAY_TEST_EMAIL,
    password: process.env.GATEWAY_TEST_PASSWORD,
};
assert.ok(credentials.email && credentials.password, 'Configure synthetic credentials for the isolated test');

const browser = { Origin: fixtureOrigin.origin, 'X-Portfolio-Request': '1' };
const loginHeaders = { ...browser, 'Content-Type': 'application/json' };
const call = (path, options) => fetch(new URL('/api/admin-gateway/' + path, fixtureOrigin), options);

test('production build keeps direct contact available without a Turnstile site key', async () => {
    const response = await fetch(fixtureOrigin);
    assert.equal(response.status, 200);
    const html = await response.text();
    const contact = html.match(/<section id="contacto"[\s\S]*?<\/section>/)?.[0];
    assert.ok(contact);
    assert.match(contact, /href="mailto:/);
    assert.match(contact, /href="https:\/\/www\.linkedin\.com\//);
    if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()) {
        assert.match(contact, /data-testid="turnstile-widget"/);
        assert.match(contact, /<form\b/);
    } else {
        assert.doesNotMatch(contact, /<form\b/);
        assert.match(contact, /El formulario no está disponible/);
    }
});

test('gateway checks the origin and revokes a server session on bodyless logout', async () => {
    const anonymous = await call('projects');
    assert.equal(anonymous.status, 401);
    assert.match(anonymous.headers.get('cache-control'), /no-store/);

    const preview = await call('admin/linkedin/preview/experiences', { method: 'POST', headers: browser });
    assert.equal(preview.status, 401);
    const invalidSection = await call('admin/linkedin/preview/projects', { method: 'POST', headers: browser });
    assert.equal(invalidSection.status, 404);

    const foreign = await call('auth/login', {
        method: 'POST',
        headers: { ...loginHeaders, Origin: 'https://foreign.example.test' },
        body: JSON.stringify(credentials),
    });
    assert.equal(foreign.status, 403);

    const login = await call('auth/login', {
        method: 'POST',
        headers: loginHeaders,
        body: JSON.stringify(credentials),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie') ?? '';
    const [sessionCookie, ...cookieAttributes] = cookie.split(';').map((part) => part.trim());
    const attributes = cookieAttributes.map((attribute) => attribute.toLowerCase());
    assert.match(sessionCookie, /^__Host-portfolio-session=/);
    assert.ok(['httponly', 'secure', 'samesite=strict', 'path=/']
        .every((attribute) => attributes.includes(attribute)), 'Expected a secure session cookie');
    assert.ok(!attributes.some((attribute) => attribute.startsWith('domain=')), 'Expected a host-only session cookie');
    const { data: user } = await login.json();
    assert.equal(user.role, 'ADMIN');
    assert.ok(!Object.hasOwn(user, 'token'), 'Bearer token must not appear in the JSON response');
    const cookieHeader = { Cookie: sessionCookie };
    assert.equal((await call('auth/me', { headers: cookieHeader })).status, 200);

    const overview = await call('messages?limit=4', { headers: cookieHeader });
    assert.equal(overview.status, 200);
    assert.match(overview.headers.get('cache-control'), /no-store/);
    assert.equal((await overview.json()).pagination.limit, 4);
    const search = await call('messages/search?deleted=true&unread=true&limit=2', {
        method: 'POST', headers: { ...cookieHeader, ...loginHeaders }, body: JSON.stringify({ search: 'fixture' }),
    });
    assert.equal(search.status, 200);
    assert.equal((await search.json()).pagination.limit, 2);
    assert.equal((await call('messages?page=0', { headers: cookieHeader })).status, 400);
    assert.equal((await call('messages', { method: 'POST', headers: { ...browser, ...cookieHeader } })).status, 404);

    const missingHeader = await call('auth/logout', {
        method: 'POST', headers: { ...cookieHeader, Origin: fixtureOrigin.origin },
    });
    assert.equal(missingHeader.status, 403);

    const logout = await call('auth/logout', { method: 'POST', headers: { ...cookieHeader, ...browser } });
    assert.equal(logout.status, 204);
    assert.ok(logout.headers.get('set-cookie')?.toLowerCase().includes('max-age=0'));
    assert.equal((await call('auth/me', { headers: cookieHeader })).status, 401);
});

test('project gateway accepts 16383 and 16384 UTF-8 bytes and rejects 16385 without updating', async () => {
    const login = await call('auth/login', {
        method: 'POST', headers: loginHeaders, body: JSON.stringify(credentials),
    });
    assert.equal(login.status, 200);
    const headers = { ...loginHeaders, Cookie: login.headers.get('set-cookie').split(';')[0] };
    const payload = bytes => {
        const data = {
            title: 'Gateway boundary', description: 'Prueba 🌎', status: 'DRAFT',
            media: { gallery: [{ url: '/projects/test/one.webp', hidden: true }], cover: 0 },
        };
        data.description += 'x'.repeat(bytes - Buffer.byteLength(JSON.stringify(data)));
        const body = JSON.stringify(data);
        assert.equal(Buffer.byteLength(body), bytes);
        return body;
    };
    let path;
    try {
        const created = await call('projects', { method: 'POST', headers, body: payload(16383) });
        assert.equal(created.status, 201);
        const { data } = await created.json();
        path = 'projects/' + data.id;
        assert.deepEqual(data.hiddenGalleryUrls, [data.imageUrl]);
        const exact = payload(16384);
        assert.equal((await call(path, { method: 'PATCH', headers, body: exact })).status, 200);
        const rejected = await call(path, { method: 'PATCH', headers, body: payload(16385) });
        assert.equal(rejected.status, 413);
        assert.match((await rejected.json()).message, /16 KiB/);
        const saved = await call(path, { headers });
        assert.equal((await saved.json()).data.description, JSON.parse(exact).description);
    } finally {
        if (path) await call(path, { method: 'DELETE', headers });
        await call('auth/logout', { method: 'POST', headers });
    }
});

test('timeline preserves complete list items and exact return links for two jobs in the same year',
    { skip: process.env.GATEWAY_TEST_TIMELINE !== 'yes' }, async () => {
        const page = async path => {
            const res = await fetch(new URL(path, fixtureOrigin));
            assert.equal(res.status, 200);
            return (await res.text()).split('</main>')[0];
        };
        const home = await page('/');
        assert.match(home, /id="trayectoria-experiencia-2024"/);
        assert.match(home, /Full-stack 2023-2024/);
        assert.match(home, /first end<\/li><\/ul><\/div><details/);
        assert.match(home, /<li>Second item\s+continuation<\/li><\/ul><p>Closing paragraph<\/p>/);
        const links = [...home.matchAll(/id="experiencia-([a-f0-9-]+)"[\s\S]*?<\/details><\/div><ul[^>]*><li><a[^>]+href="(\/proyectos\/[a-f0-9-]+)"/g)];
        assert.equal(links.length, 2);
        assert.equal(links[0][2], links[1][2]);
        assert.notEqual(links[0][1], links[1][1]);
        const project = await page(links[0][2]);
        for (const [, id] of links) assert.ok(project.includes('href="/#experiencia-' + id + '"'));
        assert.match(project, /Contribution 05/);
        assert.match(project, /Contribution 01/);
    });
