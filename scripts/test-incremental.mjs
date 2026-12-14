import assert from 'node:assert/strict';
import { mergeDmSnapshot, mergeMjobSnapshot, mergeKrkaSnapshot, mergeTelekomSnapshot, mergeA1Snapshot, mergePetrolSnapshot, mergeT2Snapshot, mergeNovartisSnapshot, mergeEuresSnapshot, mergeTrenkwalderSnapshot, mergeManpowerSnapshot, mergeOptiusSnapshot } from '../source/incremental.js';
import { MJOB_SOURCE, MJOB_URL } from '../source/mjob.js';
import { KRKA_SOURCE, KRKA_URL } from '../source/krka.js';
import { TELEKOM_SOURCE, TELEKOM_URL } from '../source/telekom.js';
import { A1_SOURCE, A1_URL } from '../source/a1.js';
import { PETROL_SOURCE, PETROL_URL } from '../source/petrol.js';
import { T2_SOURCE, T2_URL } from '../source/t2.js';
import { NOVARTIS_SOURCE, NOVARTIS_URL } from '../source/novartis.js';
import { TRENKWALDER_SOURCE, TRENKWALDER_URL } from '../source/trenkwalder-search.js';
import { MANPOWER_SOURCE, MANPOWER_URL } from '../source/manpower.js';

const previous = { jobs: [{ id: 'optius:A', source: 'Optius', title: 'Prodaja',
  url: 'https://www.optius.com/a', company: 'ABC', location: 'Maribor', duplicateGroup: 'staro' }],
sources: [{ id: 'optius', name: 'Optius', url: 'https://www.optius.com/', status: 'live', count: 1,
  likelyDuplicates: 1, special: 'ohrani' }], planned: [{ name: MJOB_SOURCE }, { name: 'SPAR Slovenija' }],
  checkedAt: '2026-11-26T10:00:00Z', captureMode: 'full',
  captureSummary: {total:1,successful:1,failed:0,retried:0,recovered:0,freshJobs:1,retainedJobs:0},
  discovery: { linkedin: { preserved: true } } };
const job = { id: 'mjob:264665', source: MJOB_SOURCE, title: 'Prodaja', company: 'ABC',
  location: 'Maribor', description: 'Pomoč pri prodaji', date: '', deadline: '', url: MJOB_URL + '/podrobnosti/264665' };
const result = { jobs: [job], state: { checkedAt: { '264665': '2026-11-27T10:00:00Z' } },
  progress: { checked: 1, total: 1844, pending: true, requested: 1 } };
const merged = mergeMjobSnapshot(previous, result, '2026-11-27T10:00:00Z');
assert.equal(merged.jobs.length, 2);
const { duplicateGroup: unused, ...oldWithoutDuplicate } = previous.jobs[0];
assert.deepEqual(merged.jobs[0], oldWithoutDuplicate,
  'Odstrani zastarelo oznako dvojnika, stari oglas pa ostane');
assert.equal(merged.sources[0].special, 'ohrani');
assert.equal(merged.sources[0].count, 1);
assert.equal(merged.sources[1].count, 1);
assert.equal(merged.sources[1].mjob.total, 1844);
assert.equal(merged.discovery.linkedin.preserved, true);
assert.equal(merged.lastFullCheckedAt, previous.checkedAt);
assert.equal(merged.captureMode, 'incremental');

assert.deepEqual(merged.captureSummary, {
  total: 1, successful: 1, failed: 0, retried: 0, recovered: 0,
  freshJobs: 1, retainedJobs: 1,
}, 'Ciljni zajem mora imeti lastno statistiko, ne povzetka celotnega zajema');
assert.deepEqual(merged.lastFullCaptureSummary, previous.captureSummary,
  'Obstoječi zadnji celotni povzetek ostane ločen od ciljnega');
assert.equal(merged.sources[1].lastCheckedAt,'2026-11-27T10:00:00Z');
assert.equal(merged.sources[1].lastSuccessAt,'2026-11-27T10:00:00Z');
assert.equal(merged.sources[1].lastAttemptAt,'2026-11-27T10:00:00Z');
assert.equal(merged.sources[1].captureStats.runs,1);
assert.equal(merged.sources[1].captureStats.successes,1);
assert.equal(merged.sources[1].captureStats.failures,0);
assert.equal(merged.sources[1].notProvenDuplicate,1);
assert.equal(merged.sources[0].notProvenDuplicate,1);

assert.equal(merged.planned.length, 0, 'Blokirani SPAR ni javni kandidat');
const second = mergeMjobSnapshot(merged, { ...result, jobs: [{ ...job, description: 'Nov opis' }] }, '2026-11-28T10:00:00Z');
assert.equal(second.jobs.length, 2);
assert.equal(second.jobs[1].description, 'Nov opis');
assert.equal(second.sources.length, 2);
assert.equal(second.lastFullCheckedAt, previous.checkedAt);

assert.deepEqual(second.lastFullCaptureSummary,previous.captureSummary,
  'Več zaporednih ciljnih posodobitev mora ohraniti isti povzetek polnega zajema');
assert.equal(second.sources.find(s=>s.id==='mjob').captureStats.runs,2);
assert.equal(second.sources.find(s=>s.id==='mjob').captureStats.successes,2);
assert.equal(second.sources.find(s=>s.id==='mjob').lastSuccessAt,'2026-11-28T10:00:00Z');
assert.equal(second.captureSummary.total,1);
assert.equal(second.captureSummary.retainedJobs,1);
const oldWithError = {...second, sources: second.sources.map(s => s.id !== 'mjob' ? s :
  {...s, status:'stale', failureKind:'access-denied',
    captureStats:{runs:3,successes:2,failures:1,retries:1,consecutiveFailures:1,consecutiveEmpty:0}})};
const recovered = mergeMjobSnapshot(oldWithError,result,'2026-11-29T10:00:00Z');
const recoveredSource=recovered.sources.find(s=>s.id==='mjob');
assert.equal(recoveredSource.status,'live');
assert.equal(recoveredSource.failureKind,null);
assert.equal(recoveredSource.captureStats.runs,4);
assert.equal(recoveredSource.captureStats.successes,3);
assert.equal(recoveredSource.captureStats.failures,1);
assert.equal(recoveredSource.captureStats.retries,1);
assert.equal(recoveredSource.captureStats.consecutiveFailures,0);

assert.deepEqual(second.jobs[0], merged.jobs[0]);
assert.throws(() => mergeMjobSnapshot(previous, { ...result, jobs: [] }), /ni uspešno/);
assert.throws(() => mergeMjobSnapshot(previous, { ...result, jobs: [{ ...job, url: 'http://bad/' }] }), /neveljaven/);
const baselineKrka = { ...merged, planned: [{ name: 'Krka' }, ...merged.planned] };
const krkaJob = { id: 'krka:9221', source: KRKA_SOURCE, title: 'Tehnolog',
  company: KRKA_SOURCE, location: 'Novo mesto', deadline: '2026-12-06', date: '',
  description: 'Pregled in vzdrževanje laboratorijske opreme',
  url: 'https://krka.csod.com/ux/ats/careersite/13/home/requisition/9221?c=krka&lang=sl-SI' };
const krkaMerged = mergeKrkaSnapshot(baselineKrka, { jobs: [krkaJob],
  progress: { checked: 1, total: 1, pending: false } }, '2026-11-28T10:00:00Z');
assert.equal(krkaMerged.jobs.length, 3);
assert.deepEqual(krkaMerged.jobs[0], baselineKrka.jobs[0]);
assert.equal(krkaMerged.sources.find(s => s.id === 'mjob').count, 1);
assert.equal(krkaMerged.sources.find(s => s.id === 'krka').url, KRKA_URL);
assert.deepEqual(krkaMerged.lastUpdatedSources, ['krka']);
assert.deepEqual(krkaMerged.discovery.mjob, merged.discovery.mjob);
assert.equal(krkaMerged.planned.some(s => s.name === 'Krka'), false);
assert.equal(krkaMerged.lastFullCheckedAt, previous.checkedAt);
assert.throws(() => mergeKrkaSnapshot(baselineKrka, { jobs: [{ ...krkaJob, url: 'https://bad.invalid/' }],
  progress: { checked: 1, total: 1 } }), /neveljaven/);
const telekomJob = { id: 'telekom:1458743333', source: TELEKOM_SOURCE,
  title: 'tehnik na terenu', company: 'Telekom Slovenije, d.d.', location: 'Maribor',
  description: 'Javna ponudba za terenskega tehnika v Mariboru', date: '2026-11-19',
  deadline: '2026-11-29',
  url: 'https://zaposlitev.telekom.si/job/tehnik-na-terenu/1458743333/' };
const baselineTelekom = { ...krkaMerged, planned: [...krkaMerged.planned, { name: 'Careerjet' }] };
const telecomMerged = mergeTelekomSnapshot(baselineTelekom, { jobs: [telekomJob],
  progress: { checked: 1, total: 1, pending: false } }, '2026-11-28T10:00:00Z');
assert.equal(telecomMerged.jobs.length, 4);
assert.equal(telecomMerged.sources.find(s => s.id === 'telekom').url, TELEKOM_URL);
assert.deepEqual(telecomMerged.lastUpdatedSources, ['telekom']);
assert.equal(telecomMerged.lastFullCheckedAt, previous.checkedAt);
assert.equal(telecomMerged.planned.some(s => s.name === 'Careerjet'), false);
assert.deepEqual(telecomMerged.jobs.slice(0, -1), krkaMerged.jobs);
assert.throws(() => mergeTelekomSnapshot(baselineTelekom, { jobs: [{ ...telekomJob,
  url: 'https://bad.invalid/' }], progress: { checked: 1, total: 1 } }), /neveljaven/);
const a1Job = { id: 'a1:9570', source: A1_SOURCE, company: A1_SOURCE,
  title: 'Ekspert za informacijsko varnost', location: 'Ljubljana',
  description: 'Uradni javni opis informacijskih varnostnih nalog', date: '2026-11-27',
  deadline: '2026-12-11', url: 'https://jobs.a1.com/sl/jobs/job/9570-ekspert-za-informacijsko-varnost' };
const a1Merged = mergeA1Snapshot(telecomMerged, { jobs: [a1Job],
  progress: { checked: 4, total: 4, foreign: 1, general: 1, pending: false } }, '2026-11-28T10:00:00Z');
assert.equal(a1Merged.jobs.length, 5);
assert.equal(a1Merged.sources.find(s => s.id === 'a1').url, A1_URL);
assert.deepEqual(a1Merged.lastUpdatedSources, ['a1']);
assert.equal(a1Merged.lastFullCheckedAt, previous.checkedAt);
assert.deepEqual(a1Merged.jobs.slice(0, -1), telecomMerged.jobs);
assert.throws(() => mergeA1Snapshot(telecomMerged, { jobs: [{ ...a1Job, url: 'https://bad.invalid/' }],
  progress: { checked: 1, total: 1 } }), /neveljaven/);
const petrolJob = { id: 'petrol:a0NQA000000TIJJ', source: PETROL_SOURCE, company: 'Petrol d.d.',
  title: 'Prodajalec', location: 'Ljubljana', description: 'Skrb za prodajno mesto in stranke',
  url: 'https://www.petrol.eu/sl/prosto-delovno-mesto/a0NQA000000TIJJ.html' };
const petrolBase = { ...a1Merged, planned: [...a1Merged.planned, { name: 'Petrol' }] };
const petrolMerged = mergePetrolSnapshot(petrolBase, { jobs: [petrolJob],
  progress: { checked: 1, total: 1, pending: false } }, '2026-12-01T10:00:00Z');
assert.equal(petrolMerged.jobs.length, 6);
assert.equal(petrolMerged.sources.find(s => s.id === 'petrol').url, PETROL_URL);
assert.equal(petrolMerged.planned.some(s => s.name === 'Petrol'), false);
assert.equal(petrolMerged.lastFullCheckedAt, previous.checkedAt);
assert.deepEqual(petrolMerged.lastUpdatedSources, ['petrol']);
assert.deepEqual(petrolMerged.jobs.slice(0, -1), a1Merged.jobs);
assert.throws(() => mergePetrolSnapshot(petrolBase, { jobs: [{ ...petrolJob, url: 'http://www.petrol.eu/' }],
  progress: { checked: 1, total: 1 } }), /neveljaven/);
const t2Job = { id: 't2:prosto-delovno-mesto-inzenirka-za-it-sisteme-mz-0326',
  source: T2_SOURCE, company: 'T-2 d.o.o.', title: 'Inženir(ka) za IT sisteme (m/ž)',
  location: 'Maribor', date: '', deadline: '', description: 'Upravljanje Linux strežnikov in infrastrukture.',
  url: 'https://www.t-2.net/prosto-delovno-mesto-inzenirka-za-it-sisteme-mz-0326' };
const t2Base = { ...petrolMerged, planned: [{ name: 'SPAR Slovenija' }, { name: 'HOFER Slovenija' },
  { name: 'Zaposlitev.net' }, { name: 'Iskra' }, { name: 'EURES (Slovenija)' }] };
const t2Merged = mergeT2Snapshot(t2Base, { jobs: [t2Job],
  progress: { checked: 1, total: 1, pending: false } }, '2026-12-01T10:00:00Z');
assert.equal(t2Merged.jobs.length, 7);
assert.equal(t2Merged.sources.find(s => s.id === 't2').url, T2_URL);
assert.equal(t2Merged.sources.find(s => s.id === 'petrol').count, 1);
assert.equal(t2Merged.sources.find(s => s.id === 'optius').count, 1);
assert.deepEqual(t2Merged.planned.map(p => p.name), ['EURES (Slovenija)']);
assert.deepEqual(t2Merged.lastUpdatedSources, ['t2']);
assert.equal(t2Merged.lastFullCheckedAt, previous.checkedAt);
assert.throws(() => mergeT2Snapshot(t2Base, { jobs: [{ ...t2Job, url: 'https://invalid.example/' }],
  progress: { checked: 1, total: 1 } }), /neveljaven/);

const novartisJob = {
  id: 'novartis:10087737', reference: 'REQ-10087737', source: NOVARTIS_SOURCE,
  title: 'Laboratorijski analitik II', company: 'Novartis', location: 'Ljubljana',
  description: 'Skrb za analizo vzorcev ter zagotavljanje skladnosti z dobrimi laboratorijskimi praksami.',
  jobCategory: 'Quality', deadline: '', date: '2026-09-14T00:00:00.000Z',
  url: 'https://www.novartis.com/si-sl/careers/career-search/job/details/req-10087737-laboratorijski-analitik-ii-qc-analyst-ii',
};
const novartisMerged = mergeNovartisSnapshot(t2Merged,
  { jobs: [novartisJob], progress: { checked: 1, total: 71, pending: true } },
  '2026-12-02T18:00:00Z');
assert.equal(novartisMerged.sources.length, t2Merged.sources.length + 1);
assert.equal(novartisMerged.jobs.length, t2Merged.jobs.length + 1);
assert.equal(novartisMerged.sources.find(s => s.id === 'novartis').count, 1);
assert.equal(novartisMerged.sources.find(s => s.id === 'novartis').url, NOVARTIS_URL);
assert.equal(novartisMerged.sources.find(s => s.id === 'novartis').novartis.total, 71);
assert.deepEqual(novartisMerged.lastUpdatedSources, ['novartis']);
assert.equal(novartisMerged.lastFullCheckedAt, t2Merged.lastFullCheckedAt,
  'Zadnji celotni zajem ostane ohranjen');
assert.deepEqual(novartisMerged.jobs.slice(0, -1), t2Merged.jobs);
assert.throws(() => mergeNovartisSnapshot(t2Merged,
  { jobs: [{ ...novartisJob, url: 'https://evil.example/req-10087737' }],
    progress: { checked: 1, total: 71 } }), /neveljaven/);


const trenkwalderJob = {
  id: 'trenkwalder:https://si.trenkwalder.com/jobs/a0t123456789012',
  source: TRENKWALDER_SOURCE, company: TRENKWALDER_SOURCE,
  title: 'Operater v proizvodnji', location: 'Maribor',
  description: 'Delo v proizvodnji', requirements: 'Natančnost in zanesljivost',
  url: 'https://si.trenkwalder.com/jobs/a0t123456789012',
};
const trenkwalderOldJob = { ...trenkwalderJob,
  id: 'trenkwalder:https://si.trenkwalder.com/jobs/a0t123456789013',
  url: 'https://si.trenkwalder.com/jobs/a0t123456789013',
  title: 'Stari oglas Trenkwalder', description: 'Stari opis',
};
const trenkwalderOldSource = {
  id: 'trenkwalder', name: TRENKWALDER_SOURCE, url: TRENKWALDER_URL,
  status: 'stale', count: 1, failureKind: 'network',
  captureStats: { runs: 2, successes: 1, failures: 1, retries: 1,
    consecutiveFailures: 1, consecutiveEmpty: 0 },
};
const trenkwalderBase = { ...novartisMerged,
  jobs: [...novartisMerged.jobs, trenkwalderOldJob],
  sources: [...novartisMerged.sources, trenkwalderOldSource],
  planned: [...novartisMerged.planned, { name: TRENKWALDER_SOURCE }] };
const trenkwalderMerged = mergeTrenkwalderSnapshot(trenkwalderBase,
  { jobs: [trenkwalderJob], progress: { checked: 1, total: 1, pending: false } },
  '2026-12-03T10:00:00Z');
assert.equal(trenkwalderMerged.jobs.filter(job => job.source === TRENKWALDER_SOURCE).length, 1,
  'Ciljna osvežitev zamenja stare oglase vira, ne dodaja dvojnikov');
assert.equal(trenkwalderMerged.jobs.length, novartisMerged.jobs.length + 1);
const trenkwalderSource = trenkwalderMerged.sources.find(s => s.id === 'trenkwalder');
assert.equal(trenkwalderSource.url, TRENKWALDER_URL);
assert.equal(trenkwalderSource.status, 'live');
assert.equal(trenkwalderSource.captureStats.runs, 3);
assert.equal(trenkwalderSource.captureStats.successes, 2);
assert.equal(trenkwalderSource.captureStats.failures, 1);
assert.equal(trenkwalderSource.captureStats.consecutiveFailures, 0);
assert.deepEqual(trenkwalderMerged.lastUpdatedSources, ['trenkwalder']);
assert.equal(trenkwalderMerged.lastFullCheckedAt, novartisMerged.lastFullCheckedAt);
assert.equal(trenkwalderMerged.planned.some(p => p.name === TRENKWALDER_SOURCE), false);
assert.deepEqual(trenkwalderMerged.jobs.filter(job => job.source !== TRENKWALDER_SOURCE), novartisMerged.jobs);
assert.throws(() => mergeTrenkwalderSnapshot(trenkwalderBase,
  { jobs: [{ ...trenkwalderJob, url: 'https://evil.example/jobs/a0t123456789012' }],
    progress: { checked: 1, total: 1, pending: false } }), /neveljaven/);

const euresRef = Buffer.from('3919911 19').toString('base64url');
const euresJob = {
  id: 'eures:' + euresRef, source: 'EURES',
  title: 'Strokovnjak za elektrotehniko',
  company: 'Primer podjetje d.o.o.', location: 'Maribor',
  description: 'Vzdrževanje elektroenergetskih naprav in pregled tehnične dokumentacije.',
  url: 'https://europa.eu/eures/portal/jv-se/jv-details/' + euresRef + '?lang=sl',
};
const euresState = { [euresRef]: '2026-12-02T18:00:00Z' };
const euresMerged = mergeEuresSnapshot(novartisMerged,
  { jobs: [euresJob], checkedAt: euresState,
    stats: { searchHits: 50, candidates: 4, failures: 0 } },
  '2026-12-02T18:01:00Z');
assert.equal(euresMerged.sources.find(s => s.id === 'eures').count, 1);
assert.deepEqual(euresMerged.lastUpdatedSources, ['eures']);
assert.equal(euresMerged.captureMode, 'incremental');
assert.equal(euresMerged.lastFullCheckedAt, novartisMerged.lastFullCheckedAt);
assert.deepEqual(euresMerged.discovery.euresCheckedAt, euresState);
assert.equal(euresMerged.discovery.euresSearchAt, '2026-12-02T18:01:00Z');
assert.deepEqual(euresMerged.jobs.slice(0, -1), novartisMerged.jobs);
assert.throws(() => mergeEuresSnapshot(novartisMerged,
  { jobs: [{ ...euresJob, url: 'https://evil.example/123' }],
    checkedAt: euresState, stats: { searchHits: 1 } }), /neveljaven/);
assert.throws(() => mergeEuresSnapshot(novartisMerged,
  { jobs: [], checkedAt: euresState, stats: { searchHits: 1 } }), /ni uspešno/);

const optiusUrl = 'https://www.optius.com/iskalci/prosta-delovna-mesta/test-job';
const optiusJob = {
  id: 'optius:' + optiusUrl, source: 'Optius', company: 'Mercator d.o.o.',
  title: 'Prodajalec', location: 'Ljubljana',
  description: 'Kratek izvirni RSS povzetek oglasa.',
  descriptionIsPartial: true, descriptionOrigin: 'Optius RSS', url: optiusUrl,
};
const optiusEmptyUrl = 'https://www.optius.com/iskalci/prosta-delovna-mesta/zaupno-delovno-mesto';
const optiusEmptyJob = {
  id: 'optius:' + optiusEmptyUrl, source: 'Optius', company: 'Zaupni delodajalec',
  title: 'Administrativna pomoč', location: '', description: '', url: optiusEmptyUrl,
};
const optiusProgress = { attempted: 1, updated: 1, cached: 0, failed: 0,
  deferred: 0, remaining: 308, accessLimited: false };
const optiusMerged = mergeOptiusSnapshot(previous,
  { jobs: [optiusJob, optiusEmptyJob], progress: optiusProgress }, '2026-12-14T23:00:00Z');
assert.equal(optiusMerged.jobs.filter(job => job.source === 'Optius').length, 2);
assert.equal(optiusMerged.jobs.find(job => job.id === optiusJob.id).descriptionIsPartial, true,
  'RSS povzetek mora ostati označen kot delen, dokler ga ne zamenja preverjena podrobnost');
assert.equal(optiusMerged.jobs.find(job => job.id === optiusEmptyJob.id).description, '',
  'Oglas brez opisa ostane objavljen brez izmišljenega besedila');
assert.equal(optiusMerged.sources.find(s => s.id === 'optius').count, 2);
assert.deepEqual(optiusMerged.sources.find(s => s.id === 'optius').detailProgress, optiusProgress);
assert.deepEqual(optiusMerged.lastUpdatedSources, ['optius']);
assert.equal(optiusMerged.lastFullCheckedAt, previous.checkedAt);
assert.equal(optiusMerged.captureMode, 'incremental');
assert.throws(() => mergeOptiusSnapshot(previous,
  { jobs: [{ ...optiusJob, url: 'https://evil.example/iskalci/prosta-delovna-mesta/test-job' }],
    progress: optiusProgress }), /neveljaven/);

const manpowerJob = {
  id: 'manpower:316772', source: MANPOWER_SOURCE, company: MANPOWER_SOURCE,
  title: 'Višji predstavnik za farmacevtske izdelke m/ž', location: 'Slovenija',
  description: 'Celovit opis delovnega mesta z nalogami, zahtevami in ponudbo.',
  summary: 'Strokovno delo na področju farmacevtskih izdelkov.',
  date: '2026-12-10',
  url: 'https://www.manpower.si/sl/job-posts/slovenija/visji-predstavnik-za-farmacevtske-izdelke-mz',
};
const manpowerProgress = { attempted: 1, updated: 1, cached: 0, failed: 0,
  deferred: 0, remaining: 0, accessLimited: false, failuresByKind: {} };
const manpowerMerged = mergeManpowerSnapshot(previous,
  { jobs: [manpowerJob], progress: manpowerProgress }, '2026-12-14T22:00:00Z');
assert.equal(manpowerMerged.jobs.length, 2);
assert.equal(manpowerMerged.sources.find(s => s.id === 'manpower').url, MANPOWER_URL);
assert.equal(manpowerMerged.sources.find(s => s.id === 'manpower').count, 1);
assert.deepEqual(manpowerMerged.sources.find(s => s.id === 'manpower').detailProgress, manpowerProgress);
assert.deepEqual(manpowerMerged.lastUpdatedSources, ['manpower']);
assert.equal(manpowerMerged.lastFullCheckedAt, previous.checkedAt);
assert.equal(manpowerMerged.captureMode, 'incremental');
const preservedOptius = manpowerMerged.jobs.find(job => job.source === 'Optius');
assert.equal(preservedOptius.id, previous.jobs[0].id);
assert.equal(preservedOptius.url, previous.jobs[0].url);
assert.equal(preservedOptius.description, previous.jobs[0].description);
assert.throws(() => mergeManpowerSnapshot(previous,
  { jobs: [{ ...manpowerJob, url: 'https://evil.example/sl/job-posts/invalid' }], progress: manpowerProgress }),
  /neveljaven/);

console.log('Ciljni zajem: stari oglasi, viri, opis, načrti in datum polnega zajema ostanejo ohranjeni.');

const dmJob = { id: 'dm:123456', source: 'dm Slovenija', company: 'dm Slovenija', title: 'Prodajalec', location: 'Maribor', url: 'https://www.dm-jobs.si/job/prodajalec/123456/' };
const dmMerged = mergeDmSnapshot(previous, { jobs: [dmJob], progress: { checked: 1 } });
assert.equal(dmMerged.sources.find(s => s.id === 'dm').count, 1);
assert.equal(dmMerged.lastFullCheckedAt, previous.checkedAt);
assert.throws(() => mergeDmSnapshot(previous, {jobs:[{...dmJob,url:'https://www.dm-jobs.si/job/prodajalec/999999/'}],progress:{}}), /neveljaven/);
