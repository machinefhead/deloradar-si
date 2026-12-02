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
const result = mergeZrszVerifiedSnapshot(snapshot, verified.jobs);
assert.deepEqual(result.stats, { confirmed: 1, rejected: 1, changed: 2 });
assert.match(result.data.jobs[0].url, /idp=3509301\/#\/pdm\/3509301/);
assert.equal(result.data.jobs[0].zrszIdStatus, 'confirmed-detail');
assert.equal(result.data.jobs[1].url, baseUrl);
assert.equal(result.data.jobs[1].zrszIdStatus, 'mismatch-detail');
assert.deepEqual(result.data.jobs[2], other);
assert.deepEqual(result.data.sources, snapshot.sources);
assert.deepEqual(result.data.captureSummary, snapshot.captureSummary);
assert.equal(result.data.checkedAt, snapshot.checkedAt);
assert.equal(result.data.lastFullCheckedAt, snapshot.lastFullCheckedAt);
assert.equal(result.data.captureMode, 'full');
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
console.log('OK: ZRSZ ciljni posnetek, preverjene povezave in ohranitev 95 drugih virov');
