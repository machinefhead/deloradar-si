// Posodobi izključno uradno potrjene ZRSZ povezave v objavljenem posnetku.
// Vsi drugi oglasi, metapodatki, statistika zajemov in čas full zajema ostanejo isti.
import assert from 'node:assert/strict';

const ZRSZ = 'ZRSZ / PoiščiDelo';
const mutable = new Set(['url', 'zrszIdCandidate', 'zrszIdCandidateSource', 'zrszIdStatus']);
const directUrl = /^https:\/\/www\.ess\.gov\.si\/iskalci-zaposlitve\/iskanje-zaposlitve\/iskanje-dela\/\?idp=(\d{6,10})\/#\/pdm\/\1$/;

function differences(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

export function mergeZrszVerifiedSnapshot(snapshot, verifiedJobs) {
  assert.ok(snapshot && Array.isArray(snapshot.jobs) && snapshot.jobs.length > 0 &&
    Array.isArray(snapshot.sources) && Array.isArray(snapshot.planned) &&
    Number.isFinite(Date.parse(snapshot.checkedAt)), 'ZRSZ: javni posnetek je neveljaven');
  assert.ok(Array.isArray(verifiedJobs) && verifiedJobs.length === snapshot.jobs.length,
    'ZRSZ: preverjanje je spremenilo število oglasov');

  let confirmed = 0, rejected = 0, changed = 0;
  const jobs = snapshot.jobs.map((before, index) => {
    const after = verifiedJobs[index];
    assert.ok(after && before.id === after.id && before.source === after.source,
      'ZRSZ: spremenjen vrstni red ali izvor oglasa');
    const changedKeys = differences(before, after);
    if (!changedKeys.length) return before;
    assert.equal(before.source, ZRSZ, 'ZRSZ: sprememba tujega vira ni dovoljena');
    assert.ok(changedKeys.every(key => mutable.has(key)),
      'ZRSZ: spremeniti je dovoljeno samo potrditvene podatke in URL');

    if (after.zrszIdStatus === 'confirmed-detail') {
      const match = String(after.url || '').match(directUrl);
      assert.ok(match && String(after.zrszIdCandidate) === match[1] &&
        String(before.zrszIdCandidate) === match[1],
      'ZRSZ: uradni ID se mora ujemati s predhodnim kandidatom in URL-jem');
      if (before.zrszIdStatus === 'confirmed-detail') {
        assert.equal(after.url, before.url, 'ZRSZ: potrjen URL ni dovoljeno prepisati');
      } else {
        assert.equal(before.zrszIdStatus, 'matched-listing-pending-detail',
          'ZRSZ: izvorno stanje kandidata ni potrjeno');
        confirmed++;
      }
    } else if (after.zrszIdStatus === 'mismatch-detail') {
      assert.equal(before.zrszIdStatus, 'matched-listing-pending-detail',
        'ZRSZ: neskladje je dovoljeno samo za čakajočega kandidata');
      assert.equal(after.url, before.url, 'ZRSZ: napačen kandidat ne sme dobiti novega URL-ja');
      rejected++;
    } else {
      throw Error('ZRSZ: nepotrjeno stanje ne sme spreminjati posnetka');
    }
    changed++;
    return after;
  });
  return { data: { ...snapshot, jobs }, stats: { confirmed, rejected, changed } };
}
