import assert from 'node:assert/strict';
import { euresSourceHint, normalizeEuresJob, excludeExistingEures, fetchEuresAdditional, reuseRecentEuresJobs, planEuresDetails } from '../source/eures-source.js';

assert.equal(euresSourceHint(Buffer.from('3495881 14').toString('base64url')), '14');
assert.equal(euresSourceHint(Buffer.from('2929234 19').toString('base64url')), '19');
const id = Buffer.from('2929234 19').toString('base64url');
const hit = { id, title: 'Varilec', description: '<p>Opis</p>', creationDate: 1793227569000,
  locationMap: { SI: [null] }, employer: { name: 'Delodajalec' } };
const detail = { id, source: 'HZZ', reference: '2929234', jvProfiles: { hr: {
  title: 'Varilec', description: '<p>Opis dela</p>', locations: [{ countryCode: 'si', cityName: 'Koper' }] } } };
const job = normalizeEuresJob(hit, detail);
assert.equal(job.location, 'Koper');
assert.equal(job.description, 'Opis dela');
assert.equal(job.euresSource, 'HZZ');
const enrichedEuresProfile = {...detail.jvProfiles.hr,
  numberOfPosts:2, positionScheduleCodes:['fulltime'],positionOfferingCode:'contracttohire',
  requiredQualificationLevelCode:'1',workingLanguageCodes:['sl','de'],
  immediateStartIndicator:false,
  employmentPeriod:{startDate:Date.parse('2026-12-10T00:00:00Z'),
    endDate:Date.parse('2027-03-10T00:00:00Z'),periodDescription:'3 mesece'},
  offeredRemunerationPackage:{remunerationBasisCode:'gross',
    salaries:[{minimumSalary:null,maximumSalary:null,referenceSalary:null}],
    benefitsSummaries:[{otherBenefit:{description:'<p>Prevoz na delo.</p>'}}]},
  personContacts:[{email:'ne-shranjuj@example.com'}],
  applicationInstructions:[{phoneNumber:'031111222'}],
};
const enrichedEures = normalizeEuresJob(hit,{...detail,jvProfiles:{hr:enrichedEuresProfile}},
  Date.parse('2026-11-25'));
assert.equal(enrichedEures.openPositions,2);
assert.equal(enrichedEures.workHours,'Polni delovni čas');
assert.equal(enrichedEures.employmentType,'contracttohire');
assert.equal(enrichedEures.contractDuration,'3 mesece');
assert.equal(enrichedEures.employmentStartDate,'2026-12-10');
assert.equal(enrichedEures.employmentEndDate,'2027-03-10');
assert.equal(enrichedEures.educationLevelCode,'1');
assert.deepEqual(enrichedEures.workingLanguages,['sl','de']);
assert.equal(enrichedEures.immediateStart,false);
assert.equal(enrichedEures.benefits,'Prevoz na delo.');
assert.equal(enrichedEures.salary,undefined,'EURES: brez zneska plače ne dodajaj plače');
const compensated = normalizeEuresJob(hit,{...detail,jvProfiles:{hr:{
  ...enrichedEuresProfile,
  offeredRemunerationPackage:{remunerationBasisCode:'gross',
    salaries:[{minimumSalary:1650,maximumSalary:2100,referenceSalary:null,
      currencyCode:'EUR',payingIntervalCode:'MONTH',remunerationTypeCode:'gross'}]},
}}},Date.parse('2026-11-25'));
assert.deepEqual(compensated.salary,{currency:'EUR',unit:'MONTH',minValue:1650,maxValue:2100});
assert.equal(compensated.salaryTypeCode,'gross');

assert.ok(!JSON.stringify(enrichedEures).includes('ne-shranjuj@example.com'));

const due = Date.parse('2026-12-20T00:00:00Z');
const dated = { ...detail, jvProfiles: { hr: { ...detail.jvProfiles.hr, lastApplicationDate: due } } };
assert.equal(normalizeEuresJob(hit, dated, Date.parse('2026-11-25T12:00:00Z')).deadline, '2026-12-20');
assert.equal(normalizeEuresJob(hit, dated, Date.parse('2026-12-21T12:00:00Z')), null,
  'EURES: potečenega oglasa ne prikažemo');
const countryOnly = normalizeEuresJob(hit, { ...detail, jvProfiles: { hr: {
  ...detail.jvProfiles.hr, locations: [{ countryCode: 'si', cityName: 'SLOVENIJA' }],
} } });
assert.equal(countryOnly.location, 'Slovenija (kraj ni naveden)');
assert.equal(countryOnly.locationConfidence, 'country-only');
const moment = Date.parse('2026-11-25T12:00:00Z');
const previousEures = [{ ...countryOnly, euresFetchedAt: new Date(moment - 13 * 3600000).toISOString() }];
assert.equal(reuseRecentEuresJobs(previousEures, moment).length, 1,
  'EURES: naslednji 12-urni zagon uporabi svež predpomnilnik');
assert.equal(reuseRecentEuresJobs(previousEures, moment + 8 * 3600000).length, 0,
  'EURES: po približno enem dnevu zahtevamo svež seznam');
assert.equal(reuseRecentEuresJobs([{ ...countryOnly }], moment).length, 0,
  'EURES: brez preverjenega časa zajema ne zaupamo predpomnilniku');
assert.equal(reuseRecentEuresJobs([{ ...previousEures[0], deadline: '2026-11-24' }], moment).length, 0,
  'EURES: poteklih oglasov iz predpomnilnika ne obdržimo');
assert.equal(normalizeEuresJob(hit, { ...detail, source: 'ZRSZ' }), null);
assert.equal(normalizeEuresJob(hit, { ...detail, jvProfiles: { hr: { locations: [{ countryCode: 'hr' }] } } }), null);
assert.equal(excludeExistingEures([job], [{ title: 'VARILEC', company: 'delodajalec' }]).unique.length, 0);
assert.equal(excludeExistingEures([job], [{ title:'VARILEC',company:'delodajalec',location:'Ljubljana' }]).unique.length,1,
  'EURES: isto delovno mesto pri istem delodajalcu v drugem mestu ni dokazani dvojnik');
assert.equal(excludeExistingEures([job], [{ title:'VARILEC',company:'delodajalec',location:'Koper, Obalno-kraška' }]).unique.length,0,
  'EURES: mesto Koper se ujema tudi z razširjeno geografsko oznako');
assert.equal(excludeExistingEures([{...job,location:'Ljubljana'},{...job,id:'eures:other',location:'Koper'}],[]).unique.length,2,
  'EURES: več krajev istega poklica mora ostati dostopnih');
const multiEures = normalizeEuresJob(hit,{...detail,jvProfiles:{hr:{...detail.jvProfiles.hr,
  locations:[{countryCode:'si',cityName:'Koper'},{countryCode:'si',cityName:'Ljubljana'},
    {countryCode:'hr',cityName:'Zagreb'}]}}});
assert.deepEqual(multiEures.locations,['Koper','Ljubljana']);
assert.equal(multiEures.location,'Koper, Ljubljana');


const responses = [
  { numberRecords: 1, jvs: [hit] }, detail,
];
const initialSearchBodies = [];
const fetchImpl = async (_url, options = {}) => {
  if (options.method === 'POST') initialSearchBodies.push(JSON.parse(options.body));
  return new Response(JSON.stringify(responses.shift()), {
    status: 200, headers: { 'content-type': 'application/json' },
  });
};
const result = await fetchEuresAdditional({ fetchImpl, pages: 1, pageSize: 1, maxDetails: 1, pauseMs: 0 });
assert.equal(result.stats.unique, 1);
assert.equal(result.jobs[0].title, 'Varilec');
assert.equal(initialSearchBodies.length, 1);
assert.equal(initialSearchBodies[0].publicationPeriod, null);
assert.equal(initialSearchBodies[0].minNumberPost, null);
assert.equal(initialSearchBodies[0].userPreferredLanguage, null);
assert.match(initialSearchBodies[0].sessionId, /^[A-Za-z0-9._-]{8,100}$/);
const searchedPages = [], searchSessions = [], searchBodies = [];
let activeSearches = 0, peakSearches = 0;
const searchOnly = await fetchEuresAdditional({ pages: 4, pageSize: 1, maxDetails: 0,
  pauseMs: 0,
  fetchImpl: async (_url, options) => {
    activeSearches++;
    peakSearches = Math.max(peakSearches, activeSearches);
    const request = JSON.parse(options.body);
    const page = request.page;
    searchSessions.push(request.sessionId);
    searchBodies.push(request);
    await new Promise(resolve => setTimeout(resolve, 5));
    activeSearches--;
    searchedPages.push(page);
    return new Response(JSON.stringify({ numberRecords: 4, jvs: [{ ...hit, id: 'probe-' + page }] }),
      { status: 200, headers: { 'content-type': 'application/json' } });
  },
});
assert.deepEqual(searchedPages.sort(), [1, 2, 3, 4]);
assert.equal(peakSearches, 1, 'EURES: iskalne strani se obdelajo zaporedno');
assert.equal(new Set(searchSessions).size, 1, 'EURES: vse strani istega zajema uporabljajo isti sessionId');
assert.ok(searchSessions[0]);
assert.ok(searchBodies.every(body => body.publicationPeriod === null &&
  body.minNumberPost === null && body.userPreferredLanguage === null));
await assert.rejects(fetchEuresAdditional({ startPage: 65, pages: 2 }), /neveljavne meje/);

// Postopno zajemanje: v drugem pregledu preskoči potrjena in nadaljuj naprej,
// brez dodatnih zahtevkov. Kandidati, ki izginejo iz iskalnika, ne ostanejo.
const scanNow = Date.parse('2026-12-02T12:00:00Z');
const mkId = n => Buffer.from(String(3900000 + n) + ' 19').toString('base64url');
const scanHits = Array.from({ length: 5 }, (_, i) => ({
  ...hit, id: mkId(i + 1), title: 'Novo delo ' + (i + 1),
}));
const fetched = n => ({ ...job, id: 'eures:' + mkId(n),
  url: 'https://europa.eu/eures/portal/jv-se/jv-details/' + mkId(n) + '?lang=sl',
  euresFetchedAt: new Date(scanNow - 86400_000).toISOString(),
  deadline: '2026-12-28',
});
const planFirst = planEuresDetails(scanHits, [], 2, scanNow);
assert.equal(planFirst.selected.length, 2);
assert.equal(planFirst.reused.length, 0);
const planSecond = planEuresDetails(scanHits, [fetched(1), fetched(2)], 2, scanNow);
assert.deepEqual(planSecond.selected.map(x => x.id), [mkId(3), mkId(4)]);
assert.equal(planSecond.reused.length, 2);
const planThird = planEuresDetails(scanHits, [1, 2, 3, 4].map(fetched), 2, scanNow);
assert.deepEqual(planThird.selected.map(x => x.id), [mkId(5)]);
assert.equal(planThird.reused.length, 4);
const planOnlyPresent = planEuresDetails(scanHits.slice(2), [fetched(1), fetched(2)], 2, scanNow);
assert.equal(planOnlyPresent.reused.length, 0, 'Oglas, ki ga ni več v iskalniku, ne ostane v predpomnilniku');
const stale = { ...fetched(1), euresFetchedAt: new Date(scanNow - 15 * 86400_000).toISOString() };
const expired = { ...fetched(2), deadline: '2026-11-25' };
const planRefresh = planEuresDetails(scanHits.slice(0, 2), [stale, expired], 2, scanNow);
assert.deepEqual(planRefresh.selected.map(x => x.id), [mkId(1)]);
assert.equal(planRefresh.reused.length, 0);
assert.throws(() => planEuresDetails(scanHits, [], 4001, scanNow), /neveljaven/);

// Ne ponavljamo 65 strani EURES vsakih 12 ur: merilo je datum dejanskega iskanja,
// ne starost posamezne že potrjene objave (največ 14 dni).
const reusedOld = { ...fetched(1),
  euresFetchedAt: new Date(scanNow - 3 * 86400_000).toISOString() };
assert.equal(reuseRecentEuresJobs([reusedOld], scanNow, 20 * 3600000,
  new Date(scanNow - 13 * 3600000).toISOString()).length, 1);
assert.equal(reuseRecentEuresJobs([reusedOld], scanNow, 20 * 3600000,
  new Date(scanNow - 21 * 3600000).toISOString()).length, 0);

// Funkcijski HTTP preizkus: dve zaporedni poizvedbi ohranjata potrjene,
// dodajata nove in zahtevata podrobnosti samo za nove EURES ID-je.
const searchBatch = scanHits.slice(0, 3);
const detailById = Object.fromEntries(searchBatch.map(h => [h.id,
  { ...detail, id: h.id, jvProfiles: { hr: { ...detail.jvProfiles.hr,
    title: h.title, lastApplicationDate: Date.parse('2026-12-28T00:00:00Z') } } }]));
async function scanWith(previous = []) {
  const calls = [];
  const output = await fetchEuresAdditional({
    pages: 1, pageSize: 3, maxDetails: 2, pauseMs: 0, now: scanNow,
    existingJobs: previous, fetchImpl: async (url, opts) => {
      calls.push(url);
      const isSearch = url.endsWith('/jv-search/search');
      const idFromUrl = isSearch ? '' : decodeURIComponent(url.split('/jv/id/')[1].split('?')[0]);
      const obj = isSearch ? { jvs: searchBatch, numberRecords: 3 } : detailById[idFromUrl];
      return new Response(JSON.stringify(obj),
        { status: 200, headers: { 'content-type': 'application/json' } });
    },
  });
  return { output, calls };
}
const scanOne = await scanWith();
assert.equal(scanOne.output.jobs.length, 2);
assert.equal(scanOne.calls.length, 3);
const scanTwo = await scanWith(scanOne.output.jobs);
assert.equal(scanTwo.output.jobs.length, 3);
assert.equal(scanTwo.calls.length, 2, 'Ob ponovnem zajemu zahtevaj samo eno novo podrobnost');
assert.equal(scanTwo.output.stats.reusedFromSearch, 2);
const scanThree = await scanWith(scanTwo.output.jobs);
assert.equal(scanThree.output.jobs.length, 3);
assert.equal(scanThree.calls.length, 1, 'Ko so vsi potrjeni, zadostuje en iskalni zahtevek');
assert.equal(scanThree.output.stats.candidates, 0);


// Preverjeni, vendar zaradi podvajanja z MojeDelo izločeni ID-ji ne smejo
// vsakič znova zavzeti kvote, kar je v prejšnjem uvozniku ustavilo napredek.
const externalDuplicate = { source: 'MojeDelo.com', title: 'Novo delo 1',
  company: 'Delodajalec', id: 'mojedelo:123', url: 'https://www.mojedelo.com/oglas/example/123' };
async function scanWithExternal(previous = [], previousCheckedAt = {}) {
  const calls = [];
  const output = await fetchEuresAdditional({
    pages: 1, pageSize: 3, maxDetails: 2, pauseMs: 0, now: scanNow,
    existingJobs: [externalDuplicate, ...previous], previousCheckedAt,
    fetchImpl: async (url, opts) => {
      calls.push(url);
      const isSearch = url.endsWith('/jv-search/search');
      const detailId = isSearch ? '' : decodeURIComponent(url.split('/jv/id/')[1].split('?')[0]);
      const data = isSearch ? { jvs: searchBatch, numberRecords: 3 } : detailById[detailId];
      return new Response(JSON.stringify(data), { status: 200,
        headers: { 'content-type': 'application/json' } });
    },
  });
  return { output, calls };
}
const externalOne = await scanWithExternal();
assert.equal(externalOne.output.jobs.length, 1, 'Prvi EURES ID je potrjen, a že objavljen pri MojeDelo');
assert.equal(Object.keys(externalOne.output.checkedAt).length, 2,
  'Evidenca mora vključevati tako objavljen kot zavrnjen ID');
const externalTwo = await scanWithExternal(externalOne.output.jobs, externalOne.output.checkedAt);
assert.equal(externalTwo.output.jobs.length, 2,
  'Drugi zajem nadaljuje pri tretjem ID, namesto da ponovno bere dvojnika');
assert.equal(externalTwo.output.stats.skippedPreviouslyChecked, 1);
assert.deepEqual(externalTwo.calls.slice(1).map(url => decodeURIComponent(
  url.split('/jv/id/')[1].split('?')[0])), [searchBatch[2].id]);
const externalThree = await scanWithExternal(externalTwo.output.jobs, externalTwo.output.checkedAt);
assert.equal(externalThree.output.stats.candidates, 0);
assert.equal(externalThree.calls.length, 1);
const oldTime = new Date(scanNow - 8 * 86400_000).toISOString();
assert.equal(planEuresDetails(searchBatch, [externalDuplicate], 2, scanNow,
  14 * 86400_000, { [searchBatch[0].id]: oldTime }).stats.suppressedRecentlyChecked, 0,
  'Po 7 dneh se kandidat sme znova preveriti');
const blockedEures = await assert.rejects(fetchEuresAdditional({
  pages: 1, pageSize: 1, maxDetails: 1, now: scanNow, pauseMs: 0,
  fetchImpl: async url => new Response(url.endsWith('/jv-search/search') ?
    JSON.stringify({ numberRecords: 1, jvs: [searchBatch[0]] }) : 'rate limited',
    { status: url.endsWith('/jv-search/search') ? 200 : 429,
      headers: { 'content-type': 'application/json' } }),
}), /nepopoln zajem/);

// Začasni 5xx pri iskanju se enkrat ponovi z omejenim premorom.
let retrySearchCalls = 0;
const retryWaits = [];
const retrySearch = await fetchEuresAdditional({
  pages: 1, pageSize: 1, maxDetails: 0, searchConcurrency: 1, pauseMs: 0,
  retryDelayMs: 1234, wait: async ms => retryWaits.push(ms), now: scanNow,
  fetchImpl: async () => {
    retrySearchCalls++;
    if (retrySearchCalls <= 3) return new Response('upstream unavailable', { status: 500 });
    return new Response(JSON.stringify({ numberRecords: 1, jvs: [searchBatch[0]] }), {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  },
});
assert.equal(retrySearchCalls, 4);
assert.deepEqual(retryWaits, [1234, 2468, 4936]);
assert.equal(retrySearch.stats.searchHits, 1);

// Časovna prekoračitev iskanja se ponovi z novim AbortSignal in omejenim premorom.
let timeoutSearchCalls = 0;
const timeoutWaits = [];
const timeoutSignals = [];
await fetchEuresAdditional({
  pages: 1, pageSize: 1, maxDetails: 0, searchConcurrency: 1, pauseMs: 0,
  retryDelayMs: 1234, wait: async ms => timeoutWaits.push(ms), now: scanNow,
  fetchImpl: async (_url, options) => {
    timeoutSearchCalls++;
    timeoutSignals.push(options.signal);
    if (timeoutSearchCalls === 1) {
      throw Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' });
    }
    return new Response(JSON.stringify({ numberRecords: 1, jvs: [searchBatch[0]] }), {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  },
});
assert.equal(timeoutSearchCalls, 2);
assert.deepEqual(timeoutWaits, [1234]);
assert.notEqual(timeoutSignals[0], timeoutSignals[1], 'Vsak ponovni poskus mora dobiti nov timeout signal');
assert.equal(timeoutSignals[1].aborted, false);

// Omejitve dostopa in 429 se ne ponavljajo.
let rateLimitedCalls = 0;
await assert.rejects(fetchEuresAdditional({
  pages: 1, pageSize: 1, maxDetails: 0, searchConcurrency: 1, pauseMs: 0,
  retryDelayMs: 0, wait: async () => {}, now: scanNow,
  fetchImpl: async () => {
    rateLimitedCalls++;
    return new Response('rate limited', { status: 429 });
  },
}), /HTTP 429/);
assert.equal(rateLimitedCalls, 1);

console.log('EURES: dodatni oglasi in deduplikacija OK');
