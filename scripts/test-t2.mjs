import assert from 'node:assert/strict';
import { getT2, parseT2Job, parseT2Listing, T2_SOURCE, T2_URL } from '../source/t2.js';

const url = 'https://www.t-2.net/prosto-delovno-mesto-inzenirka-za-it-sisteme-mz-0326';
const candidate = { id: 'prosto-delovno-mesto-inzenirka-za-it-sisteme-mz-0326', url };
const listing = `<html><main><h1>Zaposlujemo</h1><h2>Inženir(ka) za IT sisteme</h2>
  <a href="/prosto-delovno-mesto-inzenirka-za-it-sisteme-mz-0326">Več o delovnem mestu</a>
  <a href="/zaposlitev-0">Odprta prijava</a></main></html>`;
const details = `<html><header><nav>Storitve T-2</nav></header><main>
  <h1>Inženir(ka) za IT sisteme (m/ž)</h1>
  <p>Docker, Podman, Linux. Iščemo inženirja za sodobno IT infrastrukturo.</p>
  <h2>PODROČJE DELA</h2><ul><li>Administracija v okolju Linux in Windows;</li>
  <li>Upravljanje strežnikov ter nadzor sistemov in omrežij;</li>
  <li>Sodelovanje pri projektih in priprava tehnične dokumentacije.</li></ul>
  <h2>KAJ PRIČAKUJEMO?</h2><p>Vsaj tri leta izkušenj, poznavanje tehnologij Docker in Kubernetes.</p>
  <h2>KAJ NUDIMO?</h2><p>Strokovno rast, izobraževanje in prilagodljiv delovni čas.</p>
  <p>Delo bo potekalo na poslovni enoti v Mariboru na Zagrebški cesti 76.</p>
  <p>Prijave sprejemamo na elektronskem naslovu zaposlitev@t-2.com.</p>
  <div>T-2 d.o.o.</div></main><footer><p>Pišite nam</p></footer></html>`;

assert.deepEqual(parseT2Listing(listing), [candidate]);
assert.throws(() => parseT2Listing('<h1>Aktualne novice</h1>'), /seznam/);
assert.throws(() => parseT2Listing('<h1>Zaposlujemo</h1>'), /prazen/);
assert.throws(() => parseT2Listing(listing.replace(/href="\//, 'href="https://evil.example/')), /prazen/);
const job = parseT2Job(details, candidate, '2026-12-01T10:00:00Z');
assert.equal(job.id, 't2:' + candidate.id);
assert.equal(job.source, T2_SOURCE);
assert.equal(job.title, 'Inženir(ka) za IT sisteme (m/ž)');
assert.equal(job.location, 'Maribor');
assert.equal(job.deadline, '');
assert.ok(job.description.includes('Docker'));
assert.ok(job.description.includes('Kubernetes'));
assert.ok(!job.description.includes('zaposlitev@'));
assert.ok(!job.description.includes('Pišite nam'));
assert.throws(() => parseT2Job(details, { ...candidate, url: 'https://invalid.example/job' }), /povezava/);
assert.throws(() => parseT2Job(details.replace('PODROČJE DELA', '').replace('KAJ PRIČAKUJEMO?', '').replace('Iščemo', ''), candidate), /opis/);
assert.equal(parseT2Job(details.replace('Prijave sprejemamo na elektronskem naslovu', 'Prijave sprejemamo do 28. 11. 2026. Na elektronskem naslovu'), candidate, '2026-12-01T10:00:00Z'), null);

const requested = [];
const response = (html, status = 200) => new Response(html, { status, headers: { 'content-type': 'text/html' } });
const importer = await getT2({ pauseMs: 0, now: '2026-12-01T10:00:00Z', fetchImpl: async requestedUrl => {
  requested.push(requestedUrl);
  return response(requestedUrl === T2_URL ? listing : details);
} });
assert.deepEqual(requested, [T2_URL, url], 'Samo uradni seznam in en izvirni oglas');
assert.equal(importer.jobs.length, 1);
assert.deepEqual(importer.progress, { checked: 1, total: 1, pending: false });
await assert.rejects(getT2({ pauseMs: 0, fetchImpl: async () => response('Blokirano', 403) }), /HTTP 403/);

await assert.rejects(getT2({ pauseMs: 0, fetchImpl: async () =>
  new Response('{"error":"forbidden"}', { status: 200, headers: { 'content-type': 'application/json' } })
}), /ni uradni HTML/);
await assert.rejects(getT2({ pauseMs: 5001, fetchImpl: async () => response(listing) }),
  /neveljavni parametri/);

console.log('T-2: prepoznan javni seznam, poln izvirni opis, Maribor, roki, zaščita in omejen obseg zajema.');
