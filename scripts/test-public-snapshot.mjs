import assert from 'node:assert/strict';
import { fetchPublicSnapshot } from '../source/public-snapshot.js';

const snapshot = {
  jobs: [{ id: 'mjob:1234' }],
  sources: [{ id: 'mjob', lastSuccessAt: '2026-12-14T20:00:00.000Z' }],
  checkedAt: '2026-12-14T20:00:00.000Z',
  lastUpdatedSources: ['mjob'],
};
const body = JSON.stringify(snapshot);
let requestedUrl, requestedInit;
const fetched = await fetchPublicSnapshot({
  url: 'https://example.test/jobs.json?existing=1',
  cacheKey: 'run-123-attempt-2',
  timeoutMs: 1_000,
  fetchImpl: async (url, init) => {
    requestedUrl = new URL(url);
    requestedInit = init;
    return new Response(body, { status: 200, headers: {
      'content-type': 'application/json',
      'content-length': String(Buffer.byteLength(body)),
      age: '0', etag: '"fresh-snapshot"',
    } });
  },
});
assert.equal(requestedUrl.searchParams.get('existing'), '1');
assert.equal(requestedUrl.searchParams.get('_refresh'), 'run-123-attempt-2');
assert.equal(requestedInit.headers['cache-control'], 'no-cache, no-store, max-age=0');
assert.equal(requestedInit.headers.pragma, 'no-cache');
assert.ok(requestedInit.signal instanceof AbortSignal);
assert.deepEqual(fetched.snapshot, snapshot);
assert.equal(fetched.bytes.length, Buffer.byteLength(body));
assert.equal(fetched.age, '0');
assert.equal(fetched.etag, '"fresh-snapshot"');

await assert.rejects(fetchPublicSnapshot({
  url: 'https://example.test/jobs.json', cacheKey: 'run-503',
  fetchImpl: async () => new Response('unavailable', { status: 503 }),
}), /HTTP 503/);

await assert.rejects(fetchPublicSnapshot({
  url: 'https://example.test/jobs.json', cacheKey: 'run-large', maxBytes: 200,
  fetchImpl: async () => new Response(body, { status: 200, headers: { 'content-length': '201' } }),
}), /prevelik/);

console.log('Javni posnetek: vedno svež cache-busted URL, no-cache headers in velikost so preverjeni.');
