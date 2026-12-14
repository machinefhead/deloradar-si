import assert from 'node:assert/strict';
import { MJOB_SOURCE, parseMjobSitemap, parseMjobDetail, planMjobDetails, getMjob } from '../source/mjob.js';

const sitemap = '<?xml version="1.0"?><urlset>' +
  [264665, 264664, 264665].map(id => `<url><loc>https://mjob.si/jobi-studentsko-delo/podrobnosti/${id}</loc></url>`).join('') +
  '<url><loc>https://evil.example/jobi-studentsko-delo/podrobnosti/999999</loc></url></urlset>';
assert.deepEqual(parseMjobSitemap(sitemap, { minimum: 2 }), ['264665', '264664']);
assert.throws(() => parseMjobSitemap('<html>Ni sitemapa</html>', { minimum: 0 }));
assert.throws(() => parseMjobSitemap(sitemap), /nepopoln/, 'Ne objavi okrnjenega uradnega sitemapa');

function detail(id, title = 'Pomoč pri prodaji') {
  return `<html><h1 class="break-word text-h3">${title}</h1>` +
    '<span class="text-[16px] font-extralight">PODJETJE D.O.O.</span>' +
    `<div>Šifra<!-- -->: <span class="rounded-full">${id}</span></div>` +
    '<p>Kraj dela<!-- -->:</span><span>Maribor</span></p>' +
    '<p class="mt-6">Pomagaj pri prodaji in pripravi izdelkov. Piši na kadri@example.com.</p>' +
    '<div><p>Opis dela</p><ul><li>Sprejem strank</li><li>Urejanje polic</li></ul></div>' +
    '<div><p>Nudimo</p><ul><li>Fleksibilen urnik</li></ul></div>' +
    '<div><p>Zahtevana znanja</p><ul><li>Slovenščina</li></ul></div>' +
    '<p>Delovni čas<!-- -->:</span><span>Popoldan</span></p></html>';
}
const parsed = parseMjobDetail(detail(264665), '264665');
assert.equal(parsed.id, 'mjob:264665');
assert.equal(parsed.source, MJOB_SOURCE);
assert.equal(parsed.location, 'Maribor');
assert.equal(parsed.date, '');
assert.equal(parsed.deadline, '');
assert.ok(parsed.description.includes('Sprejem strank'));
assert.ok(!parsed.description.includes('kadri@example.com'));
assert.equal(parsed.workSchedule, 'Popoldan');
assert.equal(parsed.workHours,'Popoldan','Mjob: izvirni delovni čas je tudi skupno polje workHours');
assert.equal(parseMjobDetail(detail(264665).replace('Pomagaj pri prodaji in pripravi izdelkov.',
  'Pomagaj pri prodaji in pripravi izdelkov. Urna postavka je 9,3 € bruto, ob praznikih več.'),
  '264665').salary,'9,3 € bruto/uro','Mjob: izrecno objavljena bruto urna postavka');
assert.equal(parsed.salary,undefined,'Mjob: ne ugibaj plače brez javne navedbe');

assert.equal(parsed.benefits, 'Fleksibilen urnik');
assert.throws(() => parseMjobDetail(detail(264665), '264664'), /ne ustrezajo/);
assert.throws(() => parseMjobDetail('<html><h1>Ni oglasa</h1></html>', '264665'), /ne ustrezajo/);

const requested = [];
const fakeText = async url => {
  requested.push(url);
  if (url.endsWith('/sitemap.xml')) return sitemap;
  return detail(url.slice(-6));
};
const first = await getMjob({ fetchText: fakeText, minimum: 2, maxDetails: 1, pauseMs: 0,
  now: '2026-11-27T10:00:00Z' });
assert.equal(first.jobs.length, 1);
assert.equal(first.progress.total, 2);
assert.equal(first.progress.checked, 1);
assert.equal(requested.length, 2, 'Prvi zajem vsebuje samo sitemap in eno podrobnost');
requested.length = 0;
const second = await getMjob({ fetchText: fakeText, minimum: 2, maxDetails: 1, pauseMs: 0,
  previous: first.jobs, previousState: first.state, now: '2026-11-28T10:00:00Z' });
assert.equal(second.jobs.length, 2);
assert.equal(second.progress.checked, 2);
assert.equal(requested.length, 2, 'Ponovno uporabi predpomnilnik in preveri samo nov ID');
assert.ok(second.jobs.some(job => job.id === first.jobs[0].id), 'Stari oglasi se pri ciljnem uvozu ohranijo');
assert.ok(second.jobs.every(job=>job.workHours === 'Popoldan'),
  'Mjob: že preverjeni oglasi brez novega HTTP dobijo skupno polje workHours');

await assert.rejects(getMjob({ fetchText: fakeText, minimum: 2, maxDetails: 0,
  previousState: { total: 4 }, pauseMs: 0 }), /občutno krajši/);

const removed = await getMjob({ fetchText: async url => url.endsWith('/sitemap.xml') ? sitemap : null,
  minimum: 2, maxDetails: 1, pauseMs: 0, previous: second.jobs,
  previousState: second.state, now: '2026-12-20T10:00:00Z' });
assert.equal(removed.jobs.length, 1, 'Potrjeni HTTP 404 izloči samo svoj oglas');
await assert.rejects(getMjob({ fetchText: async url => {
  if (url.endsWith('/sitemap.xml')) return sitemap;
  throw Error('HTTP 403');
}, minimum: 2, maxDetails: 1, pauseMs: 0 }), /403/, 'Zavrnitev dostopa mora ustaviti uvoz');
await assert.rejects(getMjob({ maxDetails: 81 }), /prevelika/);

// Preverjanje ne sme trajno stradati starejših ID-jev, ko se vrh sitemapa obnavlja.
const manyIds = Array.from({ length: 20 }, (_, i) => String(264665 - i));
const currentTime = Date.parse('2026-12-02T13:00:00Z');
const fairFirst = planMjobDetails(manyIds, {}, 8, currentTime);
assert.deepEqual(fairFirst.todo.slice(0, 6), manyIds.slice(0, 6));
assert.deepEqual(fairFirst.todo.slice(6), [manyIds[19], manyIds[18]]);
assert.equal(fairFirst.backlog, 2);
assert.equal(new Set(fairFirst.todo).size, 8);
const fairSecond = planMjobDetails(manyIds,
  Object.fromEntries(fairFirst.todo.map(id => [id, '2026-12-02T13:00:00Z'])), 8, currentTime);
assert.deepEqual(fairSecond.todo.slice(0, 6), manyIds.slice(6, 12));
assert.deepEqual(fairSecond.todo.slice(6), [manyIds[17], manyIds[16]]);
assert.ok(!fairSecond.todo.some(id => fairFirst.todo.includes(id)),
  'Preverjeni oglasi se pred potekom predpomnilnika ne zahtevajo znova');
assert.deepEqual(planMjobDetails(manyIds, {}, 0, currentTime).todo, []);
assert.deepEqual(planMjobDetails(manyIds.slice(0, 3), {}, 8, currentTime).todo,
  manyIds.slice(0, 3), 'Majhen nabor ne ustvarja dvojnih zahtev');
const refreshing = planMjobDetails(manyIds,
  { [manyIds[4]]: '2026-11-01T10:00:00Z',
    [manyIds[5]]: '2026-11-02T10:00:00Z' }, 8, currentTime);
assert.equal(refreshing.refreshed, 2);
assert.equal(refreshing.todo.length, 8);
assert.ok(refreshing.todo.includes(manyIds[4]) && refreshing.todo.includes(manyIds[5]));

// Redni 12-urni zajem preveri do 12 oglasov in ohranja starejše v vrsti.
// Dodatna kvota ni namenjena vzporednemu ali neomejenemu pregledu sitemapa.
const regularIds = Array.from({ length: 60 }, (_, i) => String(265000 - i));
const regularQuota = planMjobDetails(regularIds, {}, 12, currentTime);
assert.equal(regularQuota.todo.length, 12);
assert.equal(regularQuota.latest, 9);
assert.equal(regularQuota.backlog, 3);
assert.equal(new Set(regularQuota.todo).size, 12);
const regularNext = planMjobDetails(regularIds, Object.fromEntries(
  regularQuota.todo.map(id => [id, '2026-12-02T13:00:00Z'])), 12, currentTime);
assert.equal(regularNext.todo.length, 12);
assert.ok(regularNext.todo.every(id => !regularQuota.todo.includes(id)),
  'Naslednji 12-urni zajem ne sme ponovno zahtevati svežih podrobnosti');


assert.throws(() => planMjobDetails(manyIds, {}, 81, currentTime), /neveljaven načrt/);

console.log('Mjob: javni sitemap, izvirni ID-ji, varni opisi, predpomnilnik, omejitve in 404: uspešno.');


// Produkcijska omejitev 36 je še vedno pod trdo mejo 50 in ne podvaja ID-jev.
const prodQuota = planMjobDetails(
  Array.from({ length: 100 }, (_, i) => String(300000-i)), {}, 36, currentTime);
assert.equal(prodQuota.todo.length, 36);
assert.equal(prodQuota.latest, 27);
assert.equal(prodQuota.backlog, 9);
assert.equal(new Set(prodQuota.todo).size, 36);


// Produkcijska omejitev 48 ostaja pod trdo mejo 50, upošteva najnovejše
// in starejše neobdelane ID-je brez podvajanja HTTP zahtev.
const expandedMjobPlan = planMjobDetails(
  Array.from({length:200},(_,i)=>String(399999-i)),{},48,currentTime);
assert.equal(expandedMjobPlan.todo.length,48);
assert.equal(expandedMjobPlan.latest,36);
assert.equal(expandedMjobPlan.backlog,12);
assert.equal(new Set(expandedMjobPlan.todo).size,48);


// Zadnjih 64 preverjanj v polnem zajemu je potekalo brez napake; zmeren dvig
// na 80 ostaja znotraj trde meje in 450 ms premora med javnimi stranmi.
const scaledIds=Array.from({length:200},(_,i)=>String(499999-i));
const scaledMjobPlan=planMjobDetails(scaledIds,{},80,currentTime);
assert.equal(scaledMjobPlan.todo.length,80);
assert.equal(scaledMjobPlan.latest,60);
assert.equal(scaledMjobPlan.backlog,20);
assert.equal(new Set(scaledMjobPlan.todo).size,80);
const scaledNext=planMjobDetails(scaledIds,
 Object.fromEntries(scaledMjobPlan.todo.map(id=>[id,'2026-12-05T13:00:00Z'])),
 80,currentTime);
assert.equal(scaledNext.todo.length,80);
assert.ok(scaledNext.todo.every(id=>!scaledMjobPlan.todo.includes(id)),
 'Mjob naj naslednji zajem ne ponavlja že prebranih svežih objav');
assert.throws(()=>planMjobDetails(scaledIds,{},81,currentTime),/neveljaven načrt/);
await assert.rejects(getMjob({maxDetails:81,fetchText:async()=>'<xml/>',
 pauseMs:0}),/prevelika omejitev/);
