import assert from 'node:assert/strict';
import { findZrszHistoricalCandidates } from '../source/zrsz-recovery.js';

const url = 'https://www.ess.gov.si/iskalci-zaposlitve/iskanje-zaposlitve/iskanje-dela/';
const pending = (ref, extra = {}) => ({ id: 'zrsz:' + ref,
  source: 'ZRSZ / PoiščiDelo', reference: ref,
  title: 'Prodajalec', deadline: '2026-12-10', url, ...extra });
const jobs = [
  pending('IE20001'), pending('RJ90001'), pending('RJ90002'),
  pending('RJ90003'), pending('RJ90004'), pending('RJ90005'),
  pending('RJ90006'), pending('RJ90007'), pending('RJ90008'),
  pending('RJ90013'),
  pending('RJ90009', { zrszIdCandidate: '3500019' }),
  pending('RJ90010', { zrszIdStatus: 'mismatch-detail' }),
  pending('RJ90011', { id: 'another-id' }),
  pending('RJ90012', { zrszIdStatus: 'confirmed-detail',
    zrszIdCandidate: '3500012', url: url + '?idp=3500012/#/pdm/3500012' }),
  { id: 'other:01', source: 'Other', reference: 'RJ90001', url },
];
const verified = [
  { reference: 'IE20001', idp: '3500001' },
  { reference: 'RJ90001', idp: '3500002' },
  { reference: 'RJ90002', idp: '3500003' },
  { reference: 'RJ90003', idp: '3500004' },
  { reference: 'RJ90004', idp: '3500005' },
  { reference: 'RJ90005', idp: '3500005' },
  { reference: 'RJ90006', idp: '3500012' },
  { reference: 'RJ90008', idp: '3500008' },
  { reference: 'RJ90008', idp: '3500098' },
  { reference: 'RJ90009', idp: '3500019' },
  { reference: 'RJ90010', idp: '3500020' },
];
const eures = [
  { reference: 'RJ90001', idp: '3500002' },
  { reference: 'RJ90002', idp: '3500999' }, // konflikt med uradno evidenco
  { reference: 'RJ90007', idp: '3500007' },
  { reference: 'RJ90008', idp: '3500008' },
];
const input = JSON.stringify(jobs);
const result = findZrszHistoricalCandidates(jobs, verified, eures);
assert.deepEqual(result.candidates.map(c => [c.reference, c.idp, c.source]), [
  ['IE20001', '3500001', 'historical-official'],
  ['RJ90001', '3500002', 'historical-official'],
  ['RJ90003', '3500004', 'historical-official'],
  ['RJ90007', '3500007', 'historical-eures'],
]);
assert.equal(result.stats.withoutCandidate, 10);
assert.equal(result.stats.historicalOfficial, 3);
assert.equal(result.stats.euresOnly, 1);
assert.equal(result.stats.conflictingHistory, 2);
assert.equal(result.stats.idAlreadyConfirmedElsewhere, 1);
assert.equal(result.stats.repeatedId, 2);
assert.equal(result.stats.noHistory, 1);
assert.equal(result.stats.byPrefix.IE, 1);
assert.equal(JSON.stringify(jobs), input, 'Revizija ne sme spremeniti posnetka');
assert.equal(findZrszHistoricalCandidates([pending('RJ99999')], [
  { reference: 'RJ99999', idp: '3500012' }], []).candidates.length, 1,
  'Zgodovinski kandidat sam zase ne sme ustvariti potrjenega URL-ja');
assert.equal(findZrszHistoricalCandidates([pending('RJ99999',
  { zrszIdCandidate: '3500012', zrszIdStatus: 'matched-listing-pending-detail' })], [
  { reference: 'RJ99999', idp: '3500012' }], []).candidates.length, 0,
  'Novega ID-ja ne predlagaj, če je že v preverjanju');
assert.throws(() => findZrszHistoricalCandidates({}, [], []), /neveljavne/);
assert.throws(() => findZrszHistoricalCandidates(jobs, {}, []), /neveljavne/);
console.log('ZRSZ: zgodovinske reference, konflikti in preprečevanje napačnih ID-jev uspešno.');
