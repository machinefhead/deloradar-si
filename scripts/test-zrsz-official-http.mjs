import assert from 'node:assert/strict';
import { matchZrszListingIds, attachZrszOfficialVerifiedLinks, verifyZrszFreshLinks,
  verifyZrszAmbiguousLinks, planZrszVerification } from '../source/zrsz-official-http.js';

const daily = [{ id: 'zrsz:RE91400', source: 'ZRSZ / PoiščiDelo', reference: 'RE91400',
  title: 'DIETNI KUHAR - M/Ž', company: 'Podjetje d.o.o.', deadline: '2026-12-01',
  url: 'https://www.ess.gov.si/iskalci-zaposlitve/iskanje-zaposlitve/iskanje-dela/' }];
const listing = [{ idDelovnoMesto: '3509311', nazivDelovnegaMesta: 'Dietni kuhar m/ž',
  delodajalec: 'PODJETJE D.O.O.', datumPrijaveDo: '2026-12-01T00:00:00+01:00' }];
const result = matchZrszListingIds(daily, listing);
assert.equal(result.stats.matched, 1);
assert.equal(result.jobs[0].zrszIdCandidate, '3509311');
assert.equal(result.jobs[0].url, daily[0].url, 'Nezavarovana kandidatna povezava ne sme prepisati ZRSZ URL-ja');
assert.equal(matchZrszListingIds(daily, [...listing, { ...listing[0], idDelovnoMesto: '3509312' }]).stats.ambiguous, 1);
assert.equal(matchZrszListingIds(daily, [{ ...listing[0], datumPrijaveDo: '2026-11-24' }]).stats.matched, 0);
const confirmed = attachZrszOfficialVerifiedLinks(daily, [{ idp: '3509311', reference: 'RE91400' }]);
assert.equal(confirmed.stats.attached, 1);
assert.match(confirmed.jobs[0].url, /\?idp=3509311\/#\/pdm\/3509311$/);
assert.equal(confirmed.jobs[0].zrszIdStatus, 'confirmed-detail');
assert.equal(attachZrszOfficialVerifiedLinks(daily, [
  { idp: '3509311', reference: 'RE91400' }, { idp: '3509312', reference: 'RE91400' },
]).stats.attached, 0);
const changed = attachZrszOfficialVerifiedLinks([{ ...daily[0], zrszIdCandidate: '3509312',
  zrszIdCandidateSource: 'ZRSZ listing' }], [{ idp: '3509311', reference: 'RE91400' }]);
assert.equal(changed.stats.attached, 0, 'Stari predpomnjeni ID ne sme prepisati današnjega');
const first = result.jobs[0];
const previous = attachZrszOfficialVerifiedLinks([first], [{ reference: 'RE91400', idp: '3509311' }]).jobs;
const newCandidate = { ...first, id: 'zrsz:RE91401', reference: 'RE91401',
  zrszIdCandidate: '3509312', zrszIdStatus: 'matched-listing-pending-detail' };
const mismatchCandidate = { ...first, id: 'zrsz:RE91402', reference: 'RE91402',
  zrszIdCandidate: '3509313', zrszIdStatus: 'matched-listing-pending-detail' };
const ieWithoutCandidate = { ...first, id: 'zrsz:IE18067', reference: 'IE18067',
  zrszIdCandidate: undefined, zrszIdStatus: undefined };
const requested = [];
const verify = await verifyZrszFreshLinks([first, newCandidate, mismatchCandidate, ieWithoutCandidate], {
  previous, maxNewDetails: 2, delayMs: 0, client: {
    async detail(idp) {
      requested.push(idp);
      return { idDelovnoMesto: idp, registerskaStevilka: idp === '3509312' ? 'RE91401' : 'RE99999' };
    },
  },
});
assert.deepEqual(requested.sort(), ['3509312', '3509313'], 'Preverjamo samo nova ID-ja, ne starih ali manjkajočih IE');
assert.equal(verify.stats.cached, 1);
assert.equal(verify.stats.verified, 1);
assert.equal(verify.stats.mismatched, 1);
assert.match(verify.jobs[0].url, /idp=3509311/);
assert.match(verify.jobs[1].url, /idp=3509312/);
assert.equal(verify.jobs[2].url, mismatchCandidate.url, 'Napačna registrska številka ne sme ustvariti neposredne povezave');
assert.equal(verify.jobs[2].zrszIdStatus, 'mismatch-detail');
assert.equal(verify.jobs[3].url, ieWithoutCandidate.url, 'IE brez kandidata ohrani iskalno povezavo');
const secondCalls = [];
const repeated = await verifyZrszFreshLinks([first, newCandidate, mismatchCandidate], {
  previous: verify.jobs, maxNewDetails: 60, delayMs: 0,
  client: { detail: async idp => { secondCalls.push(idp); throw Error('No duplicate requests'); } },
});
assert.equal(secondCalls.length, 0, 'Potrjenih in zavrnjenih ID-jev ne preverjamo ponovno ob naslednji gradnji');
assert.equal(repeated.jobs[2].zrszIdStatus, 'mismatch-detail', 'Negativni rezultat ostane v posnetku');
const throttled = await verifyZrszFreshLinks([newCandidate], { previous: [], maxNewDetails: 0,
  client: { detail: async () => { throw Error('Quota exceeded'); } } });
assert.equal(throttled.stats.attempted, 0);
const recovered = await verifyZrszFreshLinks([newCandidate], { previous: [], maxNewDetails: 1, delayMs: 0,
  client: { detail: async () => { throw Error('Temporary 503'); } } });
assert.equal(recovered.stats.errors, 1);
assert.equal(recovered.jobs[0].zrszIdStatus, 'matched-listing-pending-detail', 'Začasnih napak ne shranjujemo kot zavrnitev');
const ambiguous = { ...daily[0], id: 'zrsz:RF92345', reference: 'RF92345',
  title: 'Prodajalec - M/Ž', company: 'Podjetje d.o.o.' };
const ambiguousListings = [
  { idDelovnoMesto: '3509314', nazivDelovnegaMesta: 'Prodajalec m/ž',
    delodajalec: 'Podjetje d.o.o.', datumPrijaveDo: '2026-12-01T00:00:00+01:00' },
  { idDelovnoMesto: '3509315', nazivDelovnegaMesta: 'Prodajalec m/ž',
    delodajalec: 'Podjetje d.o.o.', datumPrijaveDo: '2026-12-01T00:00:00+01:00' },
];
const unresolved = matchZrszListingIds([ambiguous], ambiguousListings).jobs;
assert.equal(unresolved[0].zrszIdCandidate, undefined, 'Dvoumnega kandidata ne smemo pripeti brez podrobnosti');
const ambiguousCalls = [];
const resolved = await verifyZrszAmbiguousLinks(unresolved, { listings: ambiguousListings,
  maxNewDetails: 5, delayMs: 0, client: { async detail(idp) {
    ambiguousCalls.push(idp);
    return { idDelovnoMesto: idp, registerskaStevilka: idp === '3509315' ? 'RF92345' : 'RF99999' };
  } } });
assert.deepEqual(ambiguousCalls.sort(), ['3509314', '3509315']);
assert.equal(resolved.stats.verified, 1);
assert.match(resolved.jobs[0].url, /idp=3509315/);
assert.deepEqual(resolved.jobs[0].zrszCheckedIdps, ['3509314']);
const repeatedAmbiguous = await verifyZrszAmbiguousLinks(resolved.jobs, { listings: ambiguousListings,
  previous: resolved.jobs, maxNewDetails: 5, delayMs: 0,
  client: { async detail() { throw Error('Potrjenih oglasov ne preverjamo znova'); } } });
assert.equal(repeatedAmbiguous.stats.attempted, 0);
const ie = { ...ambiguous, id: 'zrsz:IE19565', reference: 'IE19565' };
const unknown = await verifyZrszAmbiguousLinks([ie], { listings: ambiguousListings,
  maxNewDetails: 5, delayMs: 0,
  client: { async detail() { throw Error('IE samo po naslovu ne preverjamo'); } } });
assert.equal(unknown.stats.attempted, 0, 'IE brez potrjene ujemajoče referenčne povezave ostane na iskalnem URL-ju');

// Isti ID lahko označuje dva podobna dnevna zapisa. Potrdimo samo pravo
// registrsko številko, brez podvojenih HTTP zahtev in napačnih URL-jev.
const duplicateCandidate = { ...newCandidate, id: 'zrsz:RJ93014', reference: 'RJ93014' };
const distinctCalls = [];
const grouped = await verifyZrszFreshLinks([newCandidate, duplicateCandidate], {
  previous: [], maxNewDetails: 1, delayMs: 0, client: { async detail(idp) {
    distinctCalls.push(idp);
    return { idDelovnoMesto: idp, registerskaStevilka: 'RE91401' };
  } },
});
assert.deepEqual(distinctCalls, ['3509312'], 'Številčni kandidat se preveri enkrat');
assert.equal(grouped.stats.verified, 1);
assert.equal(grouped.stats.mismatched, 1);
assert.equal(grouped.stats.repeatedCandidateIds, 1);
assert.match(grouped.jobs[0].url, /idp=3509312/);
assert.equal(grouped.jobs[1].zrszIdStatus, 'mismatch-detail');
assert.equal(grouped.jobs[1].url, daily[0].url);

// Manjkajoča registrska številka je napaka odgovora, ne trajna zavrnitev.
const incomplete = await verifyZrszFreshLinks([newCandidate], {
  previous: [], maxNewDetails: 1, delayMs: 0, client: {
    async detail(idp) { return { idDelovnoMesto: idp }; },
  },
});
assert.equal(incomplete.stats.errors, 1);
assert.equal(incomplete.stats.mismatched, 0);
assert.equal(incomplete.jobs[0].zrszIdStatus, 'matched-listing-pending-detail');
const limitedCalls = [];
const rateLimited = await verifyZrszFreshLinks([
  newCandidate, mismatchCandidate, { ...newCandidate, id: 'zrsz:RE91403',
    reference: 'RE91403', zrszIdCandidate: '3509317' },
  { ...newCandidate, id: 'zrsz:RE91404',
    reference: 'RE91404', zrszIdCandidate: '3509318' },
], { previous: [], maxNewDetails: 4, delayMs: 0, client: {
  async detail(idp) { limitedCalls.push(idp); throw Error('ZRSZ HTTP 429'); },
} });
assert.ok(rateLimited.stats.stoppedForErrors);
assert.ok(limitedCalls.length <= 2,
  'Ob omejitvi API ni dovoljen nov zahtevek po začetnih dveh delavcih');
const ambiguousIncomplete = await verifyZrszAmbiguousLinks(unresolved, {
  listings: ambiguousListings, maxNewDetails: 1, delayMs: 0,
  client: { async detail(idp) { return { idDelovnoMesto: idp }; } },
});
assert.equal(ambiguousIncomplete.stats.errors, 1);
assert.equal(ambiguousIncomplete.stats.mismatched, 0);
assert.ok(!ambiguousIncomplete.jobs[0].zrszCheckedIdps,
  'Brez registrske številke ne ustvarjaj negativnega predpomnilnika');


// Prednost bližnjih rokov brez stradanja drugih kandidatov in brez
// večjega števila zahtevkov. Primerjava je čista in ne obišče portala.
const urgentGroups = new Map([
  ['3509401', [{ deadline: '2027-01-20' }]],
  ['3509402', [{ deadline: '2027-01-19' }]],
  ['3509403', [{ deadline: '2026-12-04' }]],
  ['3509404', [{ deadline: '2026-12-03' }]],
  ['3509405', [{ deadline: '2026-12-02' }]],
  ['3509406', [{ deadline: '2026-12-05' }]],
]);
const prioritized = planZrszVerification(urgentGroups, 4, '2026-12-02');
assert.deepEqual(prioritized.queue.map(([id]) => id),
  ['3509405', '3509404', '3509401', '3509402']);
assert.equal(prioritized.urgentSelected, 2);
assert.equal(prioritized.regularSelected, 2);
assert.equal(prioritized.urgentCandidates, 4);
assert.equal(new Set(prioritized.queue.map(([id]) => id)).size, 4);
assert.equal(planZrszVerification(urgentGroups, 0, '2026-12-02').queue.length, 0);
assert.deepEqual(planZrszVerification(urgentGroups, 3, '2026-12-20').queue
  .map(([id]) => id), ['3509401', '3509402', '3509403'],
  'Ko ni bližnjih rokov, nadaljuj po starem vrstnem redu');

console.log('OK: uradni ZRSZ HTTP ID-ji, varno povezovanje in zaščita dvojnikov');

// Ciljni in redni zajem ne smeta ponovno zahtevati že zavrnjenega ali
// nepopolno označenega kandidata, tudi če prejšnji posnetek ni na voljo.
const ignoredStates = ['mismatch-detail', undefined, 'unknown'];
const ignored = await verifyZrszFreshLinks(ignoredStates.map(status => ({ ...newCandidate, zrszIdStatus: status })), {
  previous: [], maxNewDetails: 3, delayMs: 0,
  client: { async detail() { throw Error('Neveljavno stanje ne sme sprožiti HTTP zahteve'); } },
});
assert.equal(ignored.stats.attempted, 0);


// Dovoljeno je povečati število v 12h zajemu, ne pa istočasno
// obremenjevati portala z več kot dvema podrobnima zahtevkoma.
let simultaneous = 0, highestSimultaneous = 0;
const longCandidates = Array.from({length:6},(_,i)=>({
 ...newCandidate, id:'zrsz:RJ'+String(94020+i),
 reference:'RJ'+String(94020+i), zrszIdCandidate:String(3509600+i),
}));
const concurrencyTest=await verifyZrszFreshLinks(longCandidates,{
 previous:[],maxNewDetails:6,delayMs:0,client:{async detail(idp){
  simultaneous++;
  highestSimultaneous=Math.max(highestSimultaneous,simultaneous);
  await Promise.resolve();
  simultaneous--;
  return {idDelovnoMesto:idp,registerskaStevilka:
    'RJ'+String(94020+Number(idp)-3509600)};
 }},
});
assert.equal(concurrencyTest.stats.attempted,6);
assert.equal(concurrencyTest.stats.verified,6);
assert.ok(highestSimultaneous<=2,'ZRSZ dovoljuje največ 2 sočasna preverjanja ID-jev');
// Razširitev pod 250-varnostno mejo naj ohrani enolične ID-je
// in prednost bližnjih prijavnih rokov (40 dodatnih/alternativnih).
const largerGroups=new Map(Array.from({length:913},(_,i)=>[
  String(3500000+i),[{deadline:'2026-12-20'}]
]));
const larger=planZrszVerification(largerGroups,120,'2026-12-05');
assert.equal(larger.queue.length,120);
assert.equal(larger.regularSelected+larger.urgentSelected,120);
assert.equal(new Set(larger.queue.map(([id])=>id)).size,120);
assert.throws(()=>planZrszVerification(largerGroups,251,'2026-12-05'),
  /neveljaven načrt/);

assert.equal(new Set(concurrencyTest.jobs.map(j=>j.url)).size,6);
