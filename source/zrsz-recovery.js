// Kandidati za obnovitev ZRSZ ID-jev iz starejših lokalnih, javnih evidenc.
// Ne potrjuje povezav in NE pošilja HTTP zahtevkov. URL sme spremeniti
// šele ločeno preverjanje registrske številke prek uradnega ZRSZ detail API.
const ID = /^\d{6,10}$/;
const REF = /^[A-Z]{2}\d{5,}$/;
const DIRECT = /^https:\/\/www\.ess\.gov\.si\/iskalci-zaposlitve\/iskanje-zaposlitve\/iskanje-dela\/\?idp=(\d{6,10})\/#\/pdm\/\1$/;

function index(rows) {
  const values = new Map(), conflicts = new Set();
  for (const row of rows) {
    const reference = String(row?.reference || '').trim().toUpperCase();
    const idp = String(row?.idp || '');
    if (!REF.test(reference) || !ID.test(idp)) continue;
    if (values.has(reference) && values.get(reference) !== idp) conflicts.add(reference);
    else values.set(reference, idp);
  }
  for (const ref of conflicts) values.delete(ref);
  return { values, conflicts };
}

export function findZrszHistoricalCandidates(jobs, verified = [], eures = []) {
  if (!Array.isArray(jobs) || !Array.isArray(verified) || !Array.isArray(eures)) {
    throw Error('ZRSZ: neveljavne vhodne evidence za obnovitev ID-jev');
  }
  const official = index(verified), auxiliary = index(eures);
  const known = new Map();
  for (const job of jobs) {
    if (job?.source !== 'ZRSZ / PoiščiDelo' || job.id !== 'zrsz:' + job.reference) continue;
    const match = String(job.url || '').match(DIRECT);
    if (!match || job.zrszIdStatus !== 'confirmed-detail') continue;
    if (known.has(match[1]) && known.get(match[1]) !== job.reference) {
      throw Error('ZRSZ: dva različna uradno potrjena oglasa z istim ID-jem');
    }
    known.set(match[1], job.reference);
  }
  const missing = jobs.filter(job => job?.source === 'ZRSZ / PoiščiDelo' &&
    job.id === 'zrsz:' + job.reference && REF.test(String(job.reference)) &&
    !DIRECT.test(String(job.url || '')) && !job.zrszIdCandidate &&
    !job.zrszIdStatus);
  const proposed = [], stats = {
    withoutCandidate: missing.length, historicalOfficial: 0, euresOnly: 0,
    conflictingHistory: 0, idAlreadyConfirmedElsewhere: 0, repeatedId: 0,
    noHistory: 0, byPrefix: {},
  };
  for (const job of missing) {
    const a = official.values.get(job.reference);
    const b = auxiliary.values.get(job.reference);
    if (official.conflicts.has(job.reference) || auxiliary.conflicts.has(job.reference) ||
        (a && b && a !== b)) {
      stats.conflictingHistory++;
      continue;
    }
    const idp = a || b;
    if (!idp) { stats.noHistory++; continue; }
    if (known.has(idp) && known.get(idp) !== job.reference) {
      stats.idAlreadyConfirmedElsewhere++;
      continue;
    }
    const source = a ? 'historical-official' : 'historical-eures';
    proposed.push({ reference: job.reference, idp, source, deadline: job.deadline });
  }
  const byId = new Map();
  for (const candidate of proposed) {
    if (!byId.has(candidate.idp)) byId.set(candidate.idp, new Set());
    byId.get(candidate.idp).add(candidate.reference);
  }
  const candidates = proposed.filter(x => {
    if (byId.get(x.idp).size === 1) return true;
    stats.repeatedId++;
    return false;
  });
  for (const item of candidates) {
    if (item.source === 'historical-official') stats.historicalOfficial++;
    else stats.euresOnly++;
    const prefix = item.reference.slice(0, 2);
    stats.byPrefix[prefix] = (stats.byPrefix[prefix] || 0) + 1;
  }
  return { candidates, stats };
}
