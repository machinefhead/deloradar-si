import assert from 'node:assert/strict';
import { getPetrol, parsePetrolListing, parsePetrolJob, PETROL_SOURCE, PETROL_URL } from '../source/petrol.js';

const first = 'https://www.petrol.eu/sl/prosto-delovno-mesto/a0NQA000000TIJJ.html';
const second = 'https://www.petrol.eu/sl/prosto-delovno-mesto/a0NQA000005wcmn.html';
const listing = `<html><h1>Prosta delovna mesta</h1>
<a href="/sl/prosto-delovno-mesto/a0NQA000000TIJJ.html">Prodajalec</a>
<a href="${first}">Ponovljeni izpis</a>
<a href="${second}">Vodja projektov</a>
<a href="https://drugje.invalid/sl/prosto-delovno-mesto/a0NQA0000065DVp.html">Tuj URL</a>
<a href="/sl/kariera/prosta-delovna-mesta">Seznam</a></html>`;
assert.deepEqual(parsePetrolListing(listing), [
  { id: 'a0NQA000000TIJJ', url: first }, { id: 'a0NQA000005wcmn', url: second },
]);
assert.throws(() => parsePetrolListing('<html><h1>Podatki</h1></html>'), /ni prepoznan/);
assert.throws(() => parsePetrolListing('<h1>Prosta delovna mesta</h1>'), /prazen/);

const details = (url, deadline = '2026-12-15') => `<html><h1>Prodajalec</h1><script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: 'Oglasi' },
    { '@type': 'JobPosting', title: 'Prodajalec (m/ž)',
      url, description: '<p>Delo v trgovini. Sprejem blaga, svetovanje kupcem in urejanje prodajnega prostora.</p>' +
        '<p>Spodbujamo prijave zainteresiranih kandidatov, ki želijo sodelovati v naši prodajni ekipi.</p>',
      hiringOrganization: { name: 'Petrol d.d.' },
      jobLocation: { address: { streetAddress: 'Dunajska cesta 50', addressLocality: 'Ljubljana' } },
      datePosted: '2026-11-30', validThrough: deadline, employmentType: 'FULL_TIME' },
  ],
})}</script></html>`;
const parsed = parsePetrolJob(details(first), { id: 'a0NQA000000TIJJ', url: first }, '2026-12-01T10:00:00Z');
assert.equal(parsed.id, 'petrol:a0NQA000000TIJJ');
assert.equal(parsed.source, PETROL_SOURCE);
assert.equal(parsed.company, 'Petrol d.d.');
assert.match(parsed.location, /Ljubljana/);
assert.match(parsed.description, /Sprejem blaga/);
assert.equal(parsed.deadline, '2026-12-15');
assert.equal(parsed.employmentType, 'FULL_TIME');
assert.equal(parsePetrolJob(details(first, '2026-11-29'),
  { id: 'a0NQA000000TIJJ', url: first }, '2026-12-01T10:00:00Z'), null);
assert.throws(() => parsePetrolJob(details(first), { id: 'a0NQA000000TIJJ', url: second }), /povezava/);
assert.throws(() => parsePetrolJob(details(second), { id: 'a0NQA000000TIJJ', url: first }), /kaže drugam/);
assert.throws(() => parsePetrolJob('<html>Vnesite prijavo</html>',
  { id: 'a0NQA000000TIJJ', url: first }), /naslova ali vsebine/);
const visibleDetail = `<html><nav>Prosta delovna mesta</nav><main>
<h1>PRODAJALEC NA PRODAJNEM MESTU LJUBLJANA (M/Ž)</h1>
<h2>Na kratko o delovnem mestu</h2><p>V Petrolovi ekipi iščemo sodelavce, ki želijo
skupaj z nami skrbeti za prodajno mesto in kupce.</p>
<h2>Kraj opravljanja dela</h2><p>Dunajska cesta 50, Ljubljana</p>
<h2>Naloge, ki vas pričakujejo</h2><ul><li>Svetovanje kupcem.</li><li>Sprejem blaga.</li></ul>
<h2>Novemu sodelavcu nudimo</h2><p>Osebni razvoj, urejeno delovno okolje in uvajanje.
Prijave sprejemamo najkasneje do 12.12.2026.</p>
<a href="/prijava">Oddajte prijavo</a></main><footer>Kontakt</footer></html>`;
const htmlJob = parsePetrolJob(visibleDetail, { id: 'a0NQA000000TIJJ', url: first },
  '2026-12-01T10:00:00Z');
assert.equal(htmlJob.company, 'Petrol');
assert.equal(htmlJob.location, 'Dunajska cesta 50, Ljubljana');
assert.equal(htmlJob.deadline, '2026-12-12');
assert.match(htmlJob.description, /Sprejem blaga/);
assert.doesNotMatch(htmlJob.description, /Kontakt/);

const calls = [];
const mockFetch = async (url, opts) => {
  calls.push({ url, opts });
  return { status: 200, headers: new Headers({ 'content-type': 'text/html' }),
    text: async () => url === PETROL_URL ? listing : details(url) };
};
const result = await getPetrol({ fetchImpl: mockFetch, pauseMs: 0, now: '2026-12-01T10:00:00Z' });
assert.equal(result.jobs.length, 2);
assert.equal(result.progress.checked, 2);
assert.deepEqual(calls.map(call => call.url), [PETROL_URL, first, second]);
assert.ok(calls.every(call => call.opts.redirect === 'manual'));
await assert.rejects(() => getPetrol({ fetchImpl: async () => ({ status: 403, headers: new Headers(),
  text: async () => '' }), pauseMs: 0 }), /HTTP 403/);
await assert.rejects(() => getPetrol({ fetchImpl: async url => ({ status: url === first ? 301 : 200,
  headers: new Headers(url === first ? { location: 'http://www.petrol.eu/' } : {}),
  text: async () => url === PETROL_URL ? listing : details(url),
}), pauseMs: 0 }), /HTTP 301/, 'HTTP preusmeritev na drugo shemo ne sledimo');
console.log('Petrol: javni seznam, JobPosting, dve podrobnosti, roki in zavrnitve HTTP preverjeni.');
