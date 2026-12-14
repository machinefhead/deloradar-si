import assert from 'node:assert/strict';
import {
  NOVARTIS_SOURCE, NOVARTIS_URL, novartisPageUrl,
  parseNovartisListing, parseNovartisDetail, getNovartis,
} from '../source/novartis.js';

const now = '2026-12-02T18:00:00Z';
const reqId = n => String(10080000 + n);
const path = n => 'https://www.novartis.com/si-sl/careers/career-search/job/details/req-' +
  reqId(n) + '-testno-delovno-mesto-' + n;
const row = (n, opts = {}) => '<tr class="odd"><td class="views-field views-field-field-job-title">' +
  '<a href="' + (opts.url || path(n)) + '">Raziskovalec ' + n + '</a> Regular, Full time</td>' +
  '<td class="views-field views-field-field-job-business-unit">Research</td>' +
  '<td class="views-field views-field-field-job-country">' + (opts.country || 'Slovenija') + '</td>' +
  '<td class="views-field views-field-field-job-work-location">Mengeš</td>' +
  '<td class="views-field views-field-field-job-posted-date">01 December 2026</td></tr>';
const list = (items, count = 11) => '<html><p>Showing ' + count +
  ' results</p><table><thead><tr><th>Job Title</th></tr></thead><tbody>' +
  items.join('') + '</tbody></table></html>';
const first = list(Array.from({ length: 10 }, (_, i) => row(i + 1)));
const second = list([row(11)]);
const initial = parseNovartisListing(first);
assert.equal(initial.total, 11);
assert.equal(initial.items.length, 10);
assert.equal(initial.items[0].id, 'novartis:10080001');
assert.equal(initial.items[0].reference, 'REQ-10080001');
assert.equal(initial.items[0].location, 'Mengeš');

assert.equal(initial.items[0].locationConfidence, 'city-confirmed');
const alternateOldClass = parseNovartisListing(first.replace(/field-job-work-location/g,
  'field-job-site'));
assert.equal(alternateOldClass.items[0].location, 'Mengeš',
  'Podpri tudi prejšnje oblikovanje razpisnega stolpca');
assert.equal(parseNovartisListing(first.replace(/<td class="views-field views-field-field-job-work-location">Mengeš<\/td>/,
  '<td class="views-field views-field-field-job-work-location">Ljubljana</td>')).items[0].location,
  'Ljubljana');

assert.equal(initial.items[0].jobCategory, 'Research');
assert.equal(initial.items[0].employmentType, 'Regular, Full time');
assert.equal(initial.items[0].url, path(1));
assert.equal(parseNovartisListing(list([
  row(1, { country: 'Croatia' }), row(2, { url: 'https://phishing.example/job/req-10080002-test' }),
  row(3)] )).items.length, 1, 'Samo uradni oglasi iz Slovenije');
assert.throws(() => parseNovartisListing('<h1>Ni seznama</h1>'), /prepoznan/);
assert.throws(() => novartisPageUrl(21), /neveljavna/);
assert.equal(novartisPageUrl(3).includes('page=3'), true);
assert.ok(novartisPageUrl(0, 'desc').includes('sort=desc'));
assert.ok(novartisPageUrl(0, 'asc').includes('sort=asc'));
assert.throws(() => novartisPageUrl(0, 'sideways'), /vrstni red/);

const detail = n => '<html><script type="application/ld+json">' + JSON.stringify({
  '@context': 'https://schema.org', '@graph': [{
    '@type': 'WebSite', name: 'Novartis'
  }, {
    '@type': 'JobPosting', title: 'Raziskovalec ' + n,
    identifier: 'REQ-' + reqId(n),
    datePosted: '2026-12-01',
    validThrough: '2026-12-30',
    description: '<p>Raziskovalec izvaja znanstvene analize, vodi strokovne preglede in zagotavlja ' +
      'kakovost razvoja zdravil. Sodeluje z mednarodnimi ekipami, pripravlja porocila in redno ' +
      'preverja zanesljivost raziskovalnih podatkov.</p>',
    employmentType: 'FULL_TIME',
    jobLocation: { address: { addressLocality: 'Mengeš', addressCountry: 'SI' } },
  }]
}) + '</script><h1>Raziskovalec ' + n + '</h1>' +
  '<div class="field_job_id"><label>Job ID</label>REQ-' + reqId(n) + '</div></html>';

const result = parseNovartisDetail(detail(1), initial.items[0], Date.parse(now));
assert.equal(result.source, NOVARTIS_SOURCE);
assert.equal(result.description.includes('znanstvene analize'), true);
assert.equal(result.jobCategory, 'Research');
assert.equal(result.deadline, '2026-12-30');
assert.equal(result.title, 'Raziskovalec 1');
assert.throws(() => parseNovartisDetail(detail(2), initial.items[0], Date.parse(now)), /ID/);
assert.equal(parseNovartisDetail(detail(1).replace('2026-12-30', '2026-11-25'),
  initial.items[0], Date.parse(now)), null);
assert.throws(() => parseNovartisDetail(detail(1).replace(/"description":"[^"]*"/,
  '"description":"kratek opis"'), initial.items[0], Date.parse(now)), /nepopoln/);

async function pass(previous = [], maxDetails = 2) {
  const calls = [];
  const output = await getNovartis({ previous, maxDetails, maxPages: 2, pauseMs: 0,
    now, fetchText: async url => {
      calls.push(url);
      if (url === novartisPageUrl(0)) return first;
      if (url === novartisPageUrl(1)) return second;
      const n = Number(url.match(/req-100800(\d{2})-/)?.[1]);
      if (!Number.isInteger(n)) throw Error('Nepričakovana povezava');
      return detail(n);
    } });
  return { calls, output };
}
const a = await pass();
assert.equal(a.calls.length, 4, 'Dve strani in samo dve uradni podrobnosti');
assert.equal(a.output.jobs.length, 2);
assert.equal(a.output.progress.total, 11);
assert.equal(a.output.progress.pending, true);
const b = await pass(a.output.jobs);
assert.equal(b.output.jobs.length, 4);
assert.ok(b.calls.includes(path(3)) && b.calls.includes(path(4)));
assert.ok(!b.calls.includes(path(1)), 'Sveži opisi ne smejo biti ponovno zahtevani');
const d = await pass(b.output.jobs);
assert.equal(d.output.jobs.length, 6);
assert.equal(d.output.progress.requested, 2);

// Če razvrščanje po datumu podvoji oglas na meji strani, rezervni vrstni red
// dopolni manjkajoči ID; objava ostane vezana na preverjene uradne podrobnosti.
const duplicatePage = list([row(10)]);
const missingPage = list([row(11)]);
const fallbackCalls = [];
const fallback = await getNovartis({ maxDetails: 2, maxPages: 2, pauseMs: 0,
  now, fetchText: async url => {
    fallbackCalls.push(url);
    if (url === novartisPageUrl(0, 'desc')) return first;
    if (url === novartisPageUrl(1, 'desc')) return duplicatePage;
    if (url === novartisPageUrl(0, 'asc')) return first;
    if (url === novartisPageUrl(1, 'asc')) return missingPage;
    const n = Number(url.match(/req-100800(\d{2})-/)?.[1]);
    if (!Number.isInteger(n)) throw Error('Nepričakovana povezava');
    return detail(n);
  } });
assert.ok(fallbackCalls.includes(novartisPageUrl(1, 'asc')));
assert.equal(fallback.output.progress.listed, 11);
assert.equal(fallback.output.progress.total, 11);
assert.equal(fallback.output.progress.primaryDuplicateRows, 1);
assert.equal(fallback.output.progress.sortFallbackPages, 2);

await assert.rejects(getNovartis({ maxPages: 1, maxDetails: 1, pauseMs: 0,
  now, fetchText: async () => first }), /preveč strani/);
const partial = await getNovartis({ maxPages: 1, allowPartial: true,
  maxDetails: 1, pauseMs: 0, now, fetchText: async url =>
    url === novartisPageUrl(0) ? first : detail(1) });
assert.equal(partial.jobs.length, 1, 'Diagnostični CI preveri samo eno podrobnost');
await assert.rejects(getNovartis({ maxDetails: 2, maxPages: 2, pauseMs: 0,
  now, fetchText: async url => {
    if (url === novartisPageUrl(0)) return first;
    throw Error('HTTP 429');
  } }), /HTTP 429/, 'Ob omejitvi ne nadaljuj polnega zajema');
console.log('Novartis: uradni REQ ID, kategorizacija, opis, TTL, Slovenija in postopno zajemanje OK.');
