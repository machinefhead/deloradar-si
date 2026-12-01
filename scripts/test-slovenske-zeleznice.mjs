import assert from 'node:assert/strict';
import { getSlovenskeZeleznice, parseSzListing, parseSzJob, SZ_SOURCE, SZ_URL } from '../source/slovenske-zeleznice.js';

const first = 'https://www.sz.si/pogoji_za_zaposlitev/nadzornik-iii-v-infrastrukturi-m-z/';
const second = 'https://www.sz.si/pogoji_za_zaposlitev/tehnik-vzdrzevanja-tk/';
const listing = `<html><h2>Vsa prosta delovna mesta</h2><section>
<a href="${first}">Rok za prijavo: 4. decembra 2026 NADZORNIK III – v infrastrukturi (M/Ž) Podrobno</a>
<a href="/pogoji_za_zaposlitev/tehnik-vzdrzevanja-tk/">Rok za prijavo: 10. decembra 2026
UVAJANJE V DELO V. STOPNJA – tehnik vzdrževanja TK (M/Ž) Podrobno</a>
<a href="https://drugje.invalid/pogoji_za_zaposlitev/tuje/">Neveljavno</a></section></html>`;
const parsed = parseSzListing(listing);
assert.deepEqual(parsed.map(item => item.url), [first, second]);
assert.match(parsed[0].title, /NADZORNIK III/);
assert.doesNotMatch(parsed[0].title, /Podrobno|Rok za prijavo/);
assert.throws(() => parseSzListing('<h2>Drugi razpisi</h2>'), /ni prepoznan/);
assert.throws(() => parseSzListing('<h2>Vsa prosta delovna mesta</h2>'), /prazen/);

const details = (number, date, place = 'Pivka') => `<html><header>Kariera</header><main>
<p>Rok za oddajo vloge: ${date}</p><p>Številka: ${number}</p>
<p>Obveščamo, da družba SŽ-Infrastruktura, d.o.o., razpisuje delovno mesto.</p>
<h3>Opis dela:</h3><ul><li>Načrtovanje in izvedba vzdrževanja naprav.</li>
<li>Izvajanje pregledov, meritev in strokovnega nadzora elektroenergetskih naprav.</li>
<li>Odpravljanje okvar, koordinacija delovnih skupin in zagotavljanje varnosti.</li></ul>
<h3>Pogoji za zasedbo delovnega mesta:</h3><p>Tehniška izobrazba, MS Office in poznavanje vzdrževanja.</p>
<p>Mesto nastopa dela: ${place}.</p><p>Pogodba za nedoločen čas.</p>
<a href="/kariera/razpisi-za-prosta-delovna-mesta/">Vsa prosta delovna mesta</a>
<h6>Dodatne info</h6><p>Kontakt za dodatne informacije 01 29 14 407</p></main></html>`;
const job = parseSzJob(details('216/26', '04.12.2026'), parsed[0], '2026-12-01T10:00:00Z');
assert.equal(job.id, 'sz:216-26');
assert.equal(job.source, SZ_SOURCE);
assert.equal(job.deadline, '2026-12-04');
assert.equal(job.company, 'SŽ-Infrastruktura, d.o.o.');
assert.equal(job.location, 'Pivka');
assert.match(job.description, /Izvajanje pregledov/);
assert.doesNotMatch(job.description, /Kontakt za dodatne informacije/);
assert.equal(parseSzJob(details('216/26', '29.11.2026'), parsed[0], '2026-12-01T10:00:00Z'), null);
assert.throws(() => parseSzJob(details('216/26', '04.12.2026'),
  { ...parsed[0], url: 'http://www.sz.si/' }), /neveljavna/);
assert.throws(() => parseSzJob('<main>Oddajte prijavo</main>', parsed[0]), /ni prepoznan/);

const calls = [];
const fetchImpl = async (url, opts) => {
  calls.push({ url, opts });
  return { status: 200, headers: new Headers({ 'content-type': 'text/html' }),
    text: async () => url === SZ_URL ? listing : url === first ? details('216/26', '04.12.2026') :
      details('218/26', '10.12.2026', 'Ljubljana (2 izvajalca), Zidani Most (1 izvajalec)') };
};
const result = await getSlovenskeZeleznice({ fetchImpl, now: '2026-12-01T10:00:00Z', pauseMs: 0 });
assert.equal(result.jobs.length, 2);
assert.equal(result.progress.checked, 2);
assert.deepEqual(calls.map(call => call.url), [SZ_URL, first, second]);
assert.ok(calls.every(call => call.opts.redirect === 'manual'));
await assert.rejects(() => getSlovenskeZeleznice({ pauseMs: 0,
  fetchImpl: async () => ({ status: 429, headers: new Headers(), text: async () => '' }) }), /HTTP 429/);
await assert.rejects(() => getSlovenskeZeleznice({ pauseMs: 0,
  fetchImpl: async url => ({ status: url === first ? 302 : 200,
    headers: new Headers(url === first ? { location: 'http://www.sz.si/' } : {}),
    text: async () => url === SZ_URL ? listing : details('216/26', '04.12.2026'),
  }) }), /HTTP 302/);
console.log('Slovenske železnice: uradni seznam, številke, opis, kraj, rok in varna prekinitev ob zavrnitvi OK.');
