// Ciljna potrditev že najdenih ZRSZ ID-jev: NE zbira oglasov drugih portalov,
// NE spreminja števila oglasov, časov full zajema ali statistik virov.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { page } from '../source/page.js';
import { discoverZrszPublicClient, verifyZrszFreshLinks } from '../source/zrsz-official-http.js';
import { mergeZrszVerifiedSnapshot } from '../source/zrsz-targeted.js';

const url = 'https://machinefhead.github.io/deloradar-si/jobs.json';
const maxBytes = 35_000_000;
const maxDetails = Number(process.env.ZRSZ_LINKS_LIMIT || '20');
assert.ok(Number.isInteger(maxDetails) && maxDetails >= 1 && maxDetails <= 30,
  'ZRSZ: ciljna omejitev mora biti med 1 in 30');
const response = await fetch(url, {
  headers: { accept: 'application/json' }, signal: AbortSignal.timeout(60_000),
});
assert.equal(response.status, 200, 'ZRSZ: javni posnetek ni dosegljiv');
assert.ok(Number(response.headers.get('content-length') || 0) <= maxBytes,
  'ZRSZ: javni posnetek je prevelik');
const original = Buffer.from(await response.arrayBuffer());
assert.ok(original.length > 100 && original.length <= maxBytes, 'ZRSZ: posnetek je neveljaven');
const snapshot = JSON.parse(original.toString('utf8'));
assert.ok(Array.isArray(snapshot.jobs) && Array.isArray(snapshot.sources) &&
  Number.isFinite(Date.parse(snapshot.checkedAt)), 'ZRSZ: posnetek nima vseh podatkov');
const age = Date.now() - Date.parse(snapshot.checkedAt);
assert.ok(age >= -300_000 && age < 48 * 60 * 60 * 1000,
  'ZRSZ: posnetek je prestar; počakaj na redni celotni zajem');

const pending = snapshot.jobs.filter(job => job.source === 'ZRSZ / PoiščiDelo' &&
  job.zrszIdStatus === 'matched-listing-pending-detail' &&
  job.zrszIdCandidateSource === 'ZRSZ listing' &&
  /^\d{6,10}$/.test(String(job.zrszIdCandidate))).length;
let bytes = original;
if (pending > 0) {
  const client = await discoverZrszPublicClient();
  const checked = await verifyZrszFreshLinks(snapshot.jobs, {
    client, previous: snapshot.jobs, maxNewDetails: maxDetails, delayMs: 1000,
  });
  if (checked.stats.stoppedForErrors ||
      (checked.stats.errors > 0 && !checked.stats.verified && !checked.stats.mismatched)) {
    throw Error('ZRSZ: HTTP preverjanje je omejeno ali neuspešno, posnetka ne spreminjamo');
  }
  const merged = mergeZrszVerifiedSnapshot(snapshot, checked.jobs);
  if (merged.stats.changed > 0) bytes = Buffer.from(JSON.stringify(merged.data), 'utf8');
  console.log('ZRSZ ciljno: ' + JSON.stringify({
    pending, requested: checked.stats.attempted, confirmed: merged.stats.confirmed,
    mismatched: merged.stats.rejected, errors: checked.stats.errors,
    urgentSelected: checked.stats.urgentSelected, regularSelected: checked.stats.regularSelected,
    totalJobs: snapshot.jobs.length, originalFullCheckedAt: snapshot.checkedAt,
  }));
} else {
  console.log('ZRSZ ciljno: ni čakajočih kandidatov, brez zahtevkov uradnemu portalu');
}
await mkdir('dist', { recursive: true });
await Promise.all([
  writeFile('dist/index.html', page, 'utf8'),
  writeFile('dist/jobs.json', bytes),
]);
console.log('ZRSZ ciljno: ostali viri, število oglasov in datum celotnega zajema so ohranjeni.');
