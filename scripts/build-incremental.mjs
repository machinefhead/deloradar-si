// Samo izbrani vir: ostale oglase in povezave ohrani iz javnega posnetka.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { page } from '../source/page.js';
import { getMjob, MJOB_SOURCE } from '../source/mjob.js';
import { getOptius } from '../source/collector.js';
import { getKrka, KRKA_SOURCE } from '../source/krka.js';
import { getTelekom, TELEKOM_SOURCE } from '../source/telekom.js';
import { getA1, A1_SOURCE } from '../source/a1.js';
import { getPetrol, PETROL_SOURCE } from '../source/petrol.js';
import { getT2, T2_SOURCE } from '../source/t2.js';
import { getNovartis, NOVARTIS_SOURCE } from '../source/novartis.js';
import { getPublicTrenkwalder, TRENKWALDER_SOURCE } from '../source/trenkwalder-search.js';
import { getDm } from '../source/next-sources.js';
import { getManpower, MANPOWER_SOURCE } from '../source/manpower.js';
import { fetchPublicSnapshot } from '../source/public-snapshot.js';
import { fetchEuresAdditional } from '../source/eures-source.js';
import { mergeDmSnapshot, mergeMjobSnapshot, mergeKrkaSnapshot, mergeTelekomSnapshot, mergeA1Snapshot, mergePetrolSnapshot, mergeT2Snapshot, mergeNovartisSnapshot, mergeEuresSnapshot, mergeTrenkwalderSnapshot, mergeManpowerSnapshot, mergeOptiusSnapshot } from '../source/incremental.js';

const publicSnapshot = 'https://machinefhead.github.io/deloradar-si/jobs.json';
const source = process.env.INCREMENTAL_SOURCE || 'mjob';
assert.ok(['mjob', 'krka', 'telekom', 'a1', 'petrol', 't2', 'novartis', 'eures', 'dm', 'trenkwalder', 'manpower', 'optius'].includes(source), 'Ciljni zajem za ta vir še ni pripravljen');
const maxDetails = Number(process.env.MJOB_NEW_LIMIT || 12);
const manpowerMaxDetails = Number(process.env.MANPOWER_NEW_LIMIT || 80);
const optiusMaxDetails = Number(process.env.OPTIUS_NEW_LIMIT || 12);
assert.ok(source !== 'manpower' || (Number.isInteger(manpowerMaxDetails) && manpowerMaxDetails >= 1 && manpowerMaxDetails <= 80),
  'Manpower: na en zagon dovoli največ 80 podrobnosti');
assert.ok(source !== 'mjob' || (Number.isInteger(maxDetails) && maxDetails >= 1 && maxDetails <= 80),
  'Mjob: na en zagon dovoli največ 80 podrobnosti');
assert.ok(source !== 'optius' || (Number.isInteger(optiusMaxDetails) && optiusMaxDetails >= 1 && optiusMaxDetails <= 40),
  'Optius: na en zagon dovoli največ 40 podrobnosti');
const fixtureIndex = process.argv.indexOf('--fixture');
let bytes, baselineAge = 'fixture', baselineUrl = 'fixture', baselineEtag = 'fixture';
if (fixtureIndex >= 0) {
  assert.ok(process.argv[fixtureIndex + 1], 'Za --fixture podaj pot do jobs.json');
  bytes = await readFile(resolve(process.argv[fixtureIndex + 1]));
} else {
  const fetched = await fetchPublicSnapshot({
    url: publicSnapshot, timeoutMs: 60_000, maxBytes: 35_000_000,
  });
  bytes = fetched.bytes;
  baselineAge = fetched.age || 'not-provided';
  baselineUrl = fetched.url;
  baselineEtag = fetched.etag || 'not-provided';
}
assert.ok(bytes.length > 100 && bytes.length <= 35_000_000, 'Javni posnetek je prazen ali prevelik');
const previous = JSON.parse(bytes.toString('utf8'));
const baselineSource = previous.sources?.find(item => item.id === source);
console.log('Incremental baseline: ' + JSON.stringify({
  checkedAt: previous.checkedAt,
  lastUpdatedSources: previous.lastUpdatedSources || [],
  sourceLastSuccessAt: baselineSource?.lastSuccessAt || null,
  sourceRemaining: baselineSource?.detailProgress?.remaining ?? baselineSource?.[source]?.remaining ?? null,
  cacheAge: baselineAge, etag: baselineEtag,
  cacheBusted: baselineUrl !== 'fixture',
}));
const result = source === 'optius' ? await (async () => {
  const jobs = await getOptius({
    getPreviousJobs: async () => previous.jobs.filter(job => job.source === 'Optius'),
    maxDetails: optiusMaxDetails,
  });
  return { jobs, progress: jobs.captureProgress || {
    attempted: 0, updated: 0, cached: 0, failed: 0, deferred: 0,
    remaining: 0, accessLimited: false,
  } };
})() : source === 'manpower' ? await (async () => {
  let progress;
  const jobs = await getManpower({
    previous: previous.jobs || [], maxDetails: manpowerMaxDetails,
    onProgress: value => { progress = value; },
  });
  return { jobs, progress };
})() : source === 'dm' ? await getDm().then(jobs => ({ jobs, progress: { checked: jobs.length, pending: false } })) : source === 'trenkwalder' ? await getPublicTrenkwalder().then(jobs => ({ jobs, progress: { checked: jobs.length, total: jobs.length, pending: false } })) : source === 'mjob' ? await getMjob({
  previous: previous.jobs?.filter(j => j.source === MJOB_SOURCE),
  previousState: previous.discovery?.mjob, maxDetails,
}) : source === 'krka' ? await getKrka() : source === 'telekom' ? await getTelekom() :
  source === 'a1' ? await getA1() : source === 'petrol' ? await getPetrol() :
  source === 't2' ? await getT2() : source === 'eures' ? await fetchEuresAdditional({
    pages: Number(process.env.EURES_PAGES || 65),
    searchConcurrency: 1,
    maxDetails: Number(process.env.EURES_MAX_DETAILS || 100),
    existingJobs: previous.jobs || [],
    previousCheckedAt: previous.discovery?.euresCheckedAt || {},
  }) : await getNovartis({
    previous: previous.jobs || [],
    maxDetails: Number(process.env.NOVARTIS_MAX_DETAILS || 8),
    maxPages: Number(process.env.NOVARTIS_MAX_PAGES || 10),
    allowPartial: process.env.NOVARTIS_DIAGNOSTIC_PARTIAL === '1',
  });
const data = source === 'optius' ? mergeOptiusSnapshot(previous, result) : source === 'manpower' ? mergeManpowerSnapshot(previous, result) : source === 'dm' ? mergeDmSnapshot(previous, result) : source === 'mjob' ? mergeMjobSnapshot(previous, result) :
  source === 'krka' ? mergeKrkaSnapshot(previous, result) :
    source === 'telekom' ? mergeTelekomSnapshot(previous, result) :
      source === 'a1' ? mergeA1Snapshot(previous, result) :
        source === 'petrol' ? mergePetrolSnapshot(previous, result) :
          source === 't2' ? mergeT2Snapshot(previous, result) :
          source === 'eures' ? mergeEuresSnapshot(previous, result) : source === 'trenkwalder' ? mergeTrenkwalderSnapshot(previous, result) : mergeNovartisSnapshot(previous, result);
await mkdir('dist', { recursive: true });
await Promise.all([
  writeFile('dist/index.html', page, 'utf8'),
  writeFile('dist/jobs.json', JSON.stringify(data), 'utf8'),
]);
const sourceName = source === 'optius' ? 'Optius' : source === 'manpower' ? MANPOWER_SOURCE : source === 'dm' ? 'dm Slovenija' : source === 'mjob' ? MJOB_SOURCE : source === 'krka' ? KRKA_SOURCE :
  source === 'telekom' ? TELEKOM_SOURCE : source === 'a1' ? A1_SOURCE :
    source === 'petrol' ? PETROL_SOURCE : source === 't2' ? T2_SOURCE :
    source === 'eures' ? 'EURES' : source === 'trenkwalder' ? TRENKWALDER_SOURCE : NOVARTIS_SOURCE;
console.log(`Ciljni zajem: ${sourceName} ${result.jobs.length} oglasov, skupaj ${data.jobs.length}; ` +
  `ohranjenih ${previous.jobs.length - previous.jobs.filter(j => j.source === sourceName).length} ` +
  'oglasov iz drugih virov; drugi portali niso bili obiskani.');
