import assert from 'node:assert/strict';
import { fetchEuresZrszMatches } from '../source/eures-http.js';

const id = Buffer.from('3503870 14').toString('base64url');
const calls = [];
const mockFetch = async (url, options) => {
  calls.push({ url: String(url), method: options.method });
  let data;
  if (String(url).endsWith('/jv-search/search')) {
    const request = JSON.parse(options.body);
    assert.deepEqual(request.locationCodes, ['si']);
    assert.equal(request.resultsPerPage, 2);
    assert.equal(request.publicationPeriod, null);
    assert.equal(request.minNumberPost, null);
    assert.equal(request.userPreferredLanguage, null);
    assert.match(request.sessionId, /^[A-Za-z0-9._-]{8,100}$/);
    data = { numberRecords: 3085, jvs: [{ id, title: 'Tehnolog' },
      { id: Buffer.from('10001-1003268517-S 1').toString('base64url') }] };
  } else data = { id, source: 'ZRSZ', reference: '3503870', documentId: 'RH54049' };
  return new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } });
};
const jobs = [{ id: 'zrsz:RH54049', source: 'ZRSZ / PoiščiDelo', reference: 'RH54049' }];
const result = await fetchEuresZrszMatches(jobs, { fetchImpl: mockFetch,
  pageSize: 2, detailLimit: 2, pauseMs: 0, concurrency: 1 });
assert.equal(result.stats.searchReturned, 2);
assert.equal(result.stats.detailsFetched, 1);
assert.equal(result.stats.matchedCandidates, 1);
assert.deepEqual(result.candidates[0], { reference: 'RH54049', idp: '3503870', euresId: id });
assert.equal(calls.length, 2, 'En iskalni in en podatkovni zahtevek');
const skip = await fetchEuresZrszMatches(jobs, { fetchImpl: mockFetch,
  pageSize: 2, detailLimit: 2, excludeEuresIds: [id], pauseMs: 0 });
assert.equal(skip.stats.detailsAttempted, 0);
await assert.rejects(() => fetchEuresZrszMatches(jobs, { pageSize: 100 }), /neveljavne/);
let rateLimitedCalls = 0;
await assert.rejects(() => fetchEuresZrszMatches(jobs, { detailLimit: 0, pauseMs: 0,
  fetchImpl: async () => {
    rateLimitedCalls++;
    return new Response('rate limited', { status: 429 });
  },
}), /HTTP 429/);
assert.equal(rateLimitedCalls, 1, 'EURES: 429 se ne ponavlja');
let transientCalls = 0;
const transientWaits = [];
await fetchEuresZrszMatches(jobs, { detailLimit: 0, pageSize: 2, pauseMs: 0,
  retryDelayMs: 100, wait: async ms => transientWaits.push(ms),
  fetchImpl: async () => {
    transientCalls++;
    if (transientCalls <= 3) return new Response('upstream unavailable', { status: 502 });
    return new Response(JSON.stringify({ numberRecords: 0, jvs: [] }), {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  },
});
assert.equal(transientCalls, 4);
assert.deepEqual(transientWaits, [100, 200, 400]);

let timeoutCalls = 0;
const timeoutWaits = [];
const timeoutSignals = [];
await fetchEuresZrszMatches(jobs, { detailLimit: 0, pauseMs: 0, timeoutMs: 2000,
  retryDelayMs: 321, wait: async ms => timeoutWaits.push(ms),
  fetchImpl: async (_url, options) => {
    timeoutCalls++;
    timeoutSignals.push(options.signal);
    if (timeoutCalls === 1) {
      throw Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' });
    }
    return new Response(JSON.stringify({ numberRecords: 0, jvs: [] }), {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  },
});
assert.equal(timeoutCalls, 2);
assert.deepEqual(timeoutWaits, [321]);
assert.notEqual(timeoutSignals[0], timeoutSignals[1], 'Vsak ponovni poskus mora dobiti nov timeout signal');
assert.equal(timeoutSignals[1].aborted, false);

console.log('OK: EURES HTTP iskanje, zahtevana polja, slovenski filter, podrobnosti in predpomnjenje');
