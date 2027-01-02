const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { hash } = require('bcrypt');

const db = new URL(process.env.DATABASE_URL ?? 'http://invalid');
assert.ok(process.env.CONFIRM_LOCAL_DB_TESTS === 'yes' && db.protocol === 'postgresql:' &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(db.hostname) && db.pathname.endsWith('_test'),
    'Gateway fixtures require a dedicated local test database');

const prisma = new PrismaClient();
async function seed() {
    const email = process.env.GATEWAY_TEST_EMAIL;
    const passwordHash = await hash(process.env.GATEWAY_TEST_PASSWORD, 12);
    await prisma.user.upsert({ where: { email }, create: { email, passwordHash, role: 'ADMIN' }, update: { passwordHash } });
    const project = await prisma.project.create({ data: {
        title: 'Timeline fixture', description: 'Shared project', status: 'PUBLISHED', isPublished: true,
    } });
    for (const month of ['01', '05']) {
        await prisma.experience.create({ data: {
            company: 'Example', role: 'Role ' + month, startDate: new Date('2024-' + month + '-01'),
            description: 'Full-stack 2023-2024\r\n- ' + 'Example '.repeat(44) + 'first end\r\n- Second item\r\n  continuation\r\n\r\nClosing paragraph',
            projects: { create: { projectId: project.id, note: 'Contribution ' + month } },
        } });
    }
}
seed().catch(error => { console.error(error.name, error.code); process.exitCode = 1; }).finally(() => prisma.$disconnect());
