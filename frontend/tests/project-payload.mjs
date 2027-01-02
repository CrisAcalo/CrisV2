import assert from 'node:assert/strict';
import test from 'node:test';
import { projectPayload } from '../src/application/use-cases/projectPayload.ts';
import { maxBodyBytes, measureJsonBody } from '../src/infrastructure/api/jsonBody.ts';

const fields = {
  title: '  Proyecto  ', description: 'Edición 🌎\n"Demo"\\', status: 'DRAFT',
  imageUrl: '', galleryUrls: [], hiddenGalleryUrls: [], repoUrl: '', liveUrl: '', skillIds: [],
  caseStudy: { problem: ' ', contribution: '', decision: '', outcome: '' },
};

test('project counter measures the serialized UTF-8 request at both sides of 16 KiB', () => {
  assert.equal(maxBodyBytes, 16384);
  for (const includeStatus of [true, false]) {
    const base = Buffer.byteLength(JSON.stringify(projectPayload(fields, includeStatus)));
    for (const bytes of [16383, 16384, 16385]) {
      const description = fields.description + 'a'.repeat(bytes - base) + '  ';
      const body = projectPayload({ ...fields, description }, includeStatus);
      assert.equal(Buffer.byteLength(JSON.stringify(body)), bytes);
      assert.deepEqual(measureJsonBody(body), { bytes, excess: Math.max(0, bytes - 16384) });
      assert.equal('status' in body, includeStatus);
      assert.equal(body.caseStudy, null);
      assert.equal(body.media.cover, null);
    }
  }
});

test('a large case study keeps all 30 screenshots and 29 hidden flags with each URL sent once', () => {
  const urls = Array.from({ length: 30 }, (_, i) => 'https://example.test/' + 'x'.repeat(172) + '/' + i + '.webp');
  const full = {
    ...fields, galleryUrls: urls, hiddenGalleryUrls: urls.slice(1), imageUrl: urls[18],
    caseStudy: Object.fromEntries(Object.keys(fields.caseStudy).map(key => [key, 'a'.repeat(1496)])),
  };
  assert.ok(measureJsonBody(full).excess > 0);
  const body = projectPayload(full, true);
  assert.equal(measureJsonBody(body).excess, 0);
  assert.equal(body.media.cover, 18);
  assert.deepEqual(body.media.gallery.map(item => item.url), urls);
  assert.equal(body.media.gallery.filter(item => item.hidden).length, 29);
  for (const url of urls) assert.equal(JSON.stringify(body).split(url).length, 2);
});

test('reordering, removing and switching to a separate cover preserve visibility by URL', () => {
  const a = '/projects/demo/a.webp';
  const b = '/projects/demo/b.webp';
  const draft = { ...fields, imageUrl: b, galleryUrls: [b, a, b], hiddenGalleryUrls: [b, 'removed'] };
  assert.deepEqual(projectPayload(draft, false).media, { gallery: [{ url: b, hidden: true }, { url: a }], cover: 0 });
  assert.deepEqual(projectPayload({ ...draft, galleryUrls: [a] }, false).media, {
    gallery: [{ url: a }], cover: { url: b, hidden: true },
  });
});
