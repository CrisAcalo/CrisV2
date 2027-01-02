import assert from 'node:assert/strict';
import test from 'node:test';
import { createContactSubmissions } from '../src/presentation/utils/contactSubmission.ts';

const fields = {
  name: 'Test visitor',
  email: 'visitor@example.test',
  subject: 'Test subject',
  content: 'Private contact message',
};

test('pending contact survives reload, fresh verification and whitespace until confirmed', async () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const first = await createContactSubmissions(storage)({ ...fields, turnstileToken: 'initial-token' });
  assert.equal(values.size, 1);
  assert.match([...values.keys()][0], /^contact:pending:[a-f0-9]{64}$/);
  assert.deepEqual([...values.values()], [first.submissionId]);
  const begin = createContactSubmissions(storage);
  const retry = await begin({ ...fields, name: ' Test visitor ', turnstileToken: 'fresh-token' });
  assert.equal(retry.submissionId, first.submissionId);
  for (const key of Object.keys(fields)) {
    const changed = await begin({ ...fields, [key]: 'other' });
    assert.notEqual(changed.submissionId, first.submissionId);
    changed.clear();
  }
  assert.equal((await begin(fields)).submissionId, first.submissionId);
  retry.clear();
  assert.equal(values.size, 0);
  assert.notEqual((await begin(fields)).submissionId, first.submissionId);
});

test('rapid attempts share a key even when session storage is blocked or corrupt', async () => {
  const blocked = () => { throw new Error('Storage denied'); };
  for (const getItem of [blocked, () => 'bad key']) {
    const begin = createContactSubmissions({ getItem, setItem: blocked, removeItem: blocked });
    const [first, other] = await Promise.all([begin(fields), begin(fields)]);
    assert.match(first.submissionId, /^[0-9a-f-]{36}$/);
    assert.equal(other.submissionId, first.submissionId);
    first.clear();
    assert.notEqual((await begin(fields)).submissionId, first.submissionId);
  }
});
