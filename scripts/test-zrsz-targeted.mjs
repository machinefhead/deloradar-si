import assert from 'node:assert/strict';
import { mergeZrszVerifiedSnapshot } from '../source/zrsz-targeted.js';
import { verifyZrszFreshLinks } from '../source/zrsz-official-http.js';

const baseUrl = 'https://www.ess.gov.si/iskalci-zaposlitve/iskanje-zaposlitve/iskanje-dela/';
const pending = (ref, idp) => ({
  id: 'zrsz:' + ref, source: 'ZRSZ / PoiščiDelo', reference: ref,
  title: 'Elektrotehnik', company: 'Primer', location: 'Maribor', url: baseUrl,
  zrszIdCandidate: idp, zrszIdCandidateSource: 'ZRSZ listing',
  zrszIdStatus: 'matched-listing-pending-detail',
});
const first = pending('RJ90001', '3509301');
const second = pending('RJ90002', '3509302');
const other = { id: 'mjob:1234', source: 'Mjob', title: 'Študentsko delo', url: 'https://www.mjob.si/' };
const snapshot = {
  checkedAt: '2026-12-02T12:30:57.493Z',
  lastFullCheckedAt: '2026-12-02T12:30:57.493Z', captureMode: 'full',
  captureSummary: { runs: 96, failures: 0 },
  sources: [{ id: 'zrsz', name: 'ZRSZ / PoiščiDelo', count: 2 },
    { id: 'mjob', name: 'Mjob', count: 1 }],
  planned: [], jobs: [first, second, other],
};
const calls = [];
const verified = await verifyZrszFreshLinks(snapshot.jobs, {
  previous: snapshot.jobs, maxNewDetails: 2, delayMs: 0,
  client: { async detail(idp) {
    calls.push(idp);
    return { idDelovnoMesto: idp, registerskaStevilka: idp === '3509301' ? 'RJ90001' : 'RJ99999' };
  } },
});
assert.deepEqual(calls.sort(), ['3509301', '3509302']);
const now = '2026-12-14T22:35:00.000Z';
const result = mergeZrszVerifiedSnapshot(snapshot, verified.jobs, verified.stats, now);
assert.deepEqual(result.stats, { confirmed: 1, rejected: 1, changed: 2 });
assert.match(result.data.jobs[0].url, /idp=3509301\/#\/pdm\/3509301/);
assert.equal(result.data.jobs[0].zrszIdStatus, 'confirmed-detail');
assert.equal(result.data.jobs[1].url, baseUrl);
assert.equal(result.data.jobs[1].zrszIdStatus, 'mismatch-detail');
assert.deepEqual(result.data.jobs[2], other);
assert.deepEqual(result.data.sources[1], snapshot.sources[1]);
assert.deepEqual(result.data.sources[0].zrszLinks, {
  lastCheckedAt: now, attempted: 2, confirmed: 1, mismatched: 1, errors: 0,
  pendingBefore: 2, pendingAfter: 0, totalConfirmed: 1, totalPending: 0,
  totalMismatched: 1, noCandidate: 0, totalJobs: 2,
  urgentSelected: verified.stats.urgentSelected, regularSelected: verified.stats.regularSelected,
});
assert.equal(result.data.captureSummary.mode, 'zrsz-links');
assert.equal(result.data.captureSummary.successful, 1);
assert.equal(result.data.captureSummary.total, 1);
assert.equal(result.data.checkedAt, now);
assert.equal(result.data.lastUpdatedSources[0], 'zrsz-links');
assert.equal(result.data.lastFullCheckedAt, snapshot.lastFullCheckedAt);
assert.equal(result.data.captureMode, 'incremental');
assert.equal(snapshot.jobs[0].zrszIdStatus, 'matched-listing-pending-detail',
  'Vhodnega posnetka ne spreminjamo');
assert.throws(() => mergeZrszVerifiedSnapshot(snapshot, result.data.jobs.slice(1)),
  /število oglasov/);
assert.throws(() => mergeZrszVerifiedSnapshot(snapshot,
  [result.data.jobs[1], result.data.jobs[0], other]), /vrstni red/);
assert.throws(() => mergeZrszVerifiedSnapshot(snapshot,
  [{ ...result.data.jobs[0], location: 'Celje' }, second, other]), /potrditvene podatke/);
assert.throws(() => mergeZrszVerifiedSnapshot(snapshot,
  [first, second, { ...other, title: 'Spremenjeno' }]), /tujega vira/);
assert.throws(() => mergeZrszVerifiedSnapshot(snapshot,
  [{ ...result.data.jobs[0], url: baseUrl + '?idp=3509302/#/pdm/3509302' }, second, other]),
  /uradni ID/);
assert.throws(() => mergeZrszVerifiedSnapshot(snapshot,
  [first, { ...result.data.jobs[1], url: baseUrl + '?idp=3509302/#/pdm/3509302' }, other]),
  /napačen kandidat/);
console.log('OK: ZRSZ ciljni posnetek, napredek povezav, čas full zajema in drugi viri ohranjeni');
