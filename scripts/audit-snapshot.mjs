import { readFile } from 'node:fs/promises';

// Ne spreminja izvoza. Izračuna merljive kazalnike in previdne kandidate
// za podvajanje oziroma odvečen vir; odločitev ostane ločena od zajema.
const path = process.argv[2] || 'dist/jobs.json';
const snapshot = JSON.parse(await readFile(path, 'utf8'));
if (!Array.isArray(snapshot.jobs) || !Array.isArray(snapshot.sources)) {
  throw Error('Posnetek mora vsebovati jobs in sources');
}
const jobs = snapshot.jobs;
const normalize = value => String(value || '').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const percent = (part, whole) => whole ? Math.round(100 * part / whole) + '%' : '—';
const bySource = new Map();
const orphanSources = new Set();
for (const source of snapshot.sources) {
  if (bySource.has(source.name)) throw Error('Podvojen vir v seznamu: ' + source.name);
  bySource.set(source.name, { name: source.name, status: source.status, jobs: [], candidates: new Set() });
}
for (const job of jobs) {
  if (!bySource.has(job.source)) {
    orphanSources.add(job.source);
    bySource.set(job.source, { name: job.source, status: 'NI V SEZNAMU VIROV', jobs: [], candidates: new Set() });
  }
  bySource.get(job.source).jobs.push(job);
}

const buckets = new Map();
for (const job of jobs) {
  const title = normalize(job.title), company = normalize(job.company), location = normalize(job.location);
  if (title.length < 8 || company.length < 3 || location.length < 3) continue;
  const key = [title, company, location].join('|');
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(job);
}
let crossSourceCandidateGroups = 0;
for (const entries of buckets.values()) {
  // Trije ali več enako poimenovanih razpisov so lahko različna delovna mesta.
  if (entries.length !== 2 || entries[0].source === entries[1].source) continue;
  const [a, b] = entries;
  if (a.deadline && b.deadline && String(a.deadline).slice(0, 10) !== String(b.deadline).slice(0, 10)) continue;
  crossSourceCandidateGroups++;
  bySource.get(a.source).candidates.add(a.id);
  bySource.get(b.source).candidates.add(b.id);
}

const sourceRows = [...bySource.values()].map(source => {
  const list = source.jobs;
  const described = list.filter(job => String(job.description || '').trim()).length;
  const located = list.filter(job => String(job.location || '').trim()).length;
  const dated = list.filter(job => Number.isFinite(Date.parse(job.date || ''))).length;
  const marked = list.filter(job => job.duplicateGroup).length;
  const candidates = source.candidates.size;
  return { name: source.name, status: source.status, count: list.length,
    description: percent(described, list.length), location: percent(located, list.length),
    date: percent(dated, list.length), marked, candidates,
    maybeRedundant: list.length > 0 && list.length <= 10 && candidates === list.length };
}).sort((a, b) => a.count - b.count || a.name.localeCompare(b.name, 'sl'));

const ids = new Set(jobs.map(job => job.id));
const duplicateGroupCounts = new Map();
for (const job of jobs) if (job.duplicateGroup) duplicateGroupCounts.set(job.duplicateGroup,
  (duplicateGroupCounts.get(job.duplicateGroup) || 0) + 1);
const foreign = jobs.filter(job => /\b(?:Stuttgart|Graz|München|Munich|Berlin|Wien|Vienna|Zagreb)\b/i.test(job.location || ''));
const summary = {
  snapshot: snapshot.checkedAt || '',
  jobs: jobs.length,
  connected: snapshot.sources.length,
  sourcesLive: snapshot.sources.filter(source => source.status === 'live').length,
  duplicateIds: jobs.length - ids.size,
  markedGroups: duplicateGroupCounts.size,
  markedJobs: [...duplicateGroupCounts.values()].reduce((total, n) => total + n, 0),
  candidateGroups: crossSourceCandidateGroups,
  foreignLocations: foreign.length,
  sourcesMissingFromCatalog: [...orphanSources],
};
console.log('DeloRadar – revizija posnetka (brez spreminjanja podatkov)');
console.log(summary);
console.table(sourceRows);
for (const source of sourceRows.filter(row => row.maybeRedundant)) {
  console.log(`KANDIDAT ZA ODVEČEN VIR: ${source.name} – vseh ${source.count} zapisov ima možen par drugje; preveriti dodatne posnetke in točne povezave.`);
}
for (const job of foreign.slice(0, 12)) console.log(`TUJA LOKACIJA: ${job.source}: ${job.location} – ${job.id}`);
if (summary.duplicateIds > 0 || orphanSources.size || [...duplicateGroupCounts.values()].some(n => n < 2)) {
  process.exitCode = 1;
  console.error('Neveljavni ali nepopolni identifikatorji dvojnikov');
}


// Izključno revizija že zbranega posnetka, brez omrežnih zahtevkov.
if (process.argv.includes('--review')) {
  const zrsz = jobs.filter(j => j.source === 'ZRSZ / PoiščiDelo');
  const direct = j => /^https:\/\/www\.ess\.gov\.si\//.test(j.url || '') && /[?&]idp=\d{6,10}(?:\/|&|#|$)/.test(j.url || '');
  const unlinked = zrsz.filter(j => !direct(j));
  const breakdown = {};
  for (const j of unlinked) {
    const prefix = String(j.reference || '').match(/^[A-Z]+/i)?.[0] || 'unknown';
    const key = prefix + ':' + (j.zrszIdStatus || 'missing') + ':' + (j.zrszIdCandidate ? 'candidate' : 'no-candidate');
    breakdown[key] = (breakdown[key] || 0) + 1;
  }
  const pending = unlinked.filter(j => j.zrszIdStatus === 'matched-listing-pending-detail' &&
    /^\d{6,10}$/.test(String(j.zrszIdCandidate)));
  const uniquePending = new Set(pending.map(j => String(j.zrszIdCandidate)));
  console.log('ZRSZ AUDIT '+JSON.stringify({total:zrsz.length,direct:zrsz.filter(direct).length,unlinked:unlinked.length,breakdown,
    pendingReferences: pending.length, uniquePendingIds: uniquePending.size,
    sharedIdCandidates: pending.length - uniquePending.size,
    stats:snapshot.sources.find(s=>s.id==='zrsz')?.zrsz}));
  const linkedin = jobs.filter(j => j.source === 'LinkedIn Jobs (prek DelovnaMesta.si)');
  const day = String(snapshot.checkedAt || '').slice(0, 10);
  console.log('LINKEDIN QUALITY '+JSON.stringify({
    total: linkedin.length,
    withoutLocation: linkedin.filter(j => !String(j.location || '').trim()).length,
    countryOnly: linkedin.filter(j => String(j.location || '').includes('kraj ni naveden')).length,
    verifiedRemote: linkedin.filter(j => String(j.location || '').startsWith('Delo na daljavo')).length,
    expiredAtSnapshot: linkedin.filter(j => /^\d{4}-\d{2}-\d{2}$/.test(String(j.deadline || '')) &&
      j.deadline < day).length,
  }));
  for (const s of snapshot.sources.filter(s=>['mjob','linkedin'].includes(s.id))) {
    console.log('PROGRESS '+JSON.stringify({id:s.id,count:s.count,progress:s.mjob || s.scanProgress}));
  }
  for (const s of snapshot.sources.filter(s=>s.id==='workable_laundryheap'||s.id==='smart_coface'||(s.count>0&&s.notProvenDuplicate===0))) {
    for (const job of jobs.filter(j=>j.source===s.name)) {
      const pairs=jobs.filter(j=>j.id!==job.id&&j.source!==job.source&&
        (j.url===job.url||job.duplicateGroup&&j.duplicateGroup===job.duplicateGroup));
      const fields=j=>({source:j.source,title:j.title,company:j.company,location:j.location,date:j.date,deadline:j.deadline,url:j.url,
        descriptionLength:String(j.description||'').trim().length});
      console.log('OVERLAP REVIEW '+JSON.stringify({job:fields(job),pairs:pairs.map(j=>({...fields(j),sameUrl:j.url===job.url,
        sameDescription:!!job.description&&normalize(j.description)===normalize(job.description)}))}));
    }
  }
}


// Meritev popolnosti: ne enačimo praznega polja z napako vira.
// Izpis samo agregatov, brez novih zahtevkov ali spreminjanja oglasov.
if (process.argv.includes('--review')) {
  const has = value => Array.isArray(value) ? value.some(has)
    : typeof value === 'string' ? Boolean(value.trim())
    : typeof value === 'number' ? Number.isFinite(value)
    : value && typeof value === 'object' ? Object.values(value).some(has) : false;
  const fields = {
    title: j => has(j.title),
    company: j => has(j.company),
    location: j => has(j.location) || has(j.locations),
    description: j => has(j.description),
    descriptionPartial: j => has(j.description) && j.descriptionIsPartial === true,
    date: j => Number.isFinite(Date.parse(j.date || '')),
    deadline: j => Number.isFinite(Date.parse(j.deadline || '')),
    employmentType: j => has(j.employmentType),
    duration: j => has(j.employmentDuration) || has(j.contractDuration) || has(j.duration),
    workHours: j => has(j.workHours),
    requirements: j => has(j.requirements),
    education: j => has(j.education),
    experience: j => has(j.experience),
    salary: j => has(j.salary),
    url: j => /^https:\/\//.test(j.url || ''),
    directZrsz: j => /[?&]idp=\d{6,10}(?:\/|&|#|$)/.test(j.url || ''),
  };
  const measure = list => Object.fromEntries(Object.entries(fields)
    .filter(([name]) => name !== 'directZrsz' || list.every(j => j.source === 'ZRSZ / PoiščiDelo'))
    .map(([name, fn]) => [name, list.filter(fn).length]));
  console.log('COMPLETENESS TOTAL ' + JSON.stringify({ count: jobs.length, populated: measure(jobs) }));
  for (const [name, source] of [...bySource.entries()].sort((a,b) => b[1].jobs.length-a[1].jobs.length)) {
    console.log('COMPLETENESS SOURCE ' + JSON.stringify({name, count: source.jobs.length, status: source.status, populated: measure(source.jobs)}));
  }
  console.log('COMPLETENESS FIELD KEYS ' + JSON.stringify([...new Set(jobs.flatMap(j => Object.keys(j)))].sort()));
}
