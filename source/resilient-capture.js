// Neodvisni zajemi: omejena sočasnost, ena ponovitev na koncu,
// ohranitev prejšnjih podatkov ob napaki. Nobena zahteva se ne ponovi po 403/429.
import { markLikelyDuplicates } from './duplicates.js';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const validDate = x => typeof x === 'string' && Number.isFinite(Date.parse(x));
export function failureDetail(error) {
  const messages = [];
  for (let current = error, depth = 0; current && depth < 4; current = current.cause, depth++) {
    let message = String(current.message || current || '').trim();
    if (!message) continue;
    message = message
      .replace(/https?:\/\/[^\s"'<>]+/gi, value => {
        try {
          const url = new URL(value);
          return url.origin + url.pathname;
        } catch {
          return '[URL]';
        }
      })
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[e-pošta]')
      .replace(/\bBearer\s+\S+/gi, 'Bearer [skrito]')
      .replace(/\b(api[_-]?key|token|secret|password|authorization)\b(\s*[:=]\s*)[^\s,;]+/gi, '$1$2[skrito]')
      .replace(/\s+/g, ' ')
      .trim();
    if (message && !messages.includes(message)) messages.push(message);
  }
  return messages.join(' <- ').slice(0, 240);
}

export function failureKind(error) {
  const chain = [];
  for (let e = error, n = 0; e && n < 4; e = e.cause, n++) {
    chain.push(String(e.message || e), String(e.code || ''), String(e.status || e.statusCode || ''));
  }
  const msg = chain.join(' ');
  if (/\b429\b|too many requests|rate.limit/i.test(msg)) return 'rate-limited';
  if (/\b(?:401|403|451)\b|forbidden|robots\.txt|access denied|challenge|izziv|captcha|one moment,\s*please|request is being verified/i.test(msg)) return 'access-denied';
  if (/timeout|timed out|abort|ECONNRESET|ECONNREFUSED|EAI_AGAIN|ENOTFOUND|fetch failed|network|\b5\d\d\b/i.test(msg)) return 'temporary';
  return 'invalid-response';
}

function validateJobs(source, jobs) {
  if (!Array.isArray(jobs)) throw Error('Neveljaven seznam oglasov');
  const ids = new Set();
  for (const j of jobs) {
    if (!j?.id || !j.title || j.source !== source.name || !/^https:\/\//.test(j.url || '') || ids.has(j.id))
      throw Error('Neveljaven ali podvojen oglas vira');
    ids.add(j.id);
  }
  return jobs;
}

export async function collectWithRetry(sources, factories, {
  concurrency = 10, retryDelayMs = 3000, betweenRetriesMs = 1500,
  wait = sleep, log = console.log, warn = console.warn,
} = {}) {
  if (sources.length !== factories.length || new Set(sources.map(s => s.id)).size !== sources.length ||
      new Set(sources.map(s => s.name)).size !== sources.length || factories.some(fn => typeof fn !== 'function') ||
      !Number.isInteger(concurrency) || concurrency < 1 || concurrency > 20)
    throw Error('Neveljavna konfiguracija zajema');
  const results = new Array(sources.length);
  const started = Date.now();
  async function attempt(i, attempts) {
    const source = sources[i];
    try {
      const jobs = validateJobs(source, await factories[i]());
      log('DeloRadar: vir ' + source.id + ' pripravljen v ' + Math.round((Date.now() - started) / 1000) + ' s (' + jobs.length + ' oglasov), poskus ' + attempts);
      return { status: 'fulfilled', value: jobs, attempts, finishedAt: new Date().toISOString() };
    } catch (error) {
      const kind = failureKind(error);
      const detail = failureDetail(error);
      warn('DeloRadar: vir ' + source.id + ' neuspešen: ' + kind +
        (detail ? ' (' + detail + ')' : '') + ', poskus ' + attempts);
      return { status: 'rejected', kind, attempts, finishedAt: new Date().toISOString() };
    }
  }
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, sources.length) }, async () => {
    while (next < sources.length) { const i = next++; results[i] = await attempt(i, 1); }
  }));
  const retry = results.map((r, i) => r.status === 'rejected' &&
    !['access-denied', 'rate-limited'].includes(r.kind) ? i : -1).filter(i => i >= 0);
  if (retry.length) {
    log('DeloRadar: zaključna ponovitev ' + retry.length + ' virov: ' + retry.map(i => sources[i].id).join(', '));
    await wait(retryDelayMs);
    for (let k = 0; k < retry.length; k++) {
      if (k) await wait(betweenRetriesMs);
      const i = retry[k];
      results[i] = await attempt(i, 2);
    }
  }
  return results;
}

// Audit je namerno konservativen: le natančno enak izvorni URL (ne generičen
// seznam) ali že potrjena zelo verjetna medportalska skupina; ničesar ne briše.
export function auditSourceOverlap(jobs, sources) {
  const urlBuckets = new Map(), groupBuckets = new Map();
  for (const j of jobs) {
    if (!urlBuckets.has(j.url)) urlBuckets.set(j.url, []);
    urlBuckets.get(j.url).push(j);
    if (j.duplicateGroup) {
      if (!groupBuckets.has(j.duplicateGroup)) groupBuckets.set(j.duplicateGroup, []);
      groupBuckets.get(j.duplicateGroup).push(j);
    }
  }
  const covered = new Set();
  for (const list of [...urlBuckets.values(), ...groupBuckets.values()]) {
    const names = new Set(list.map(j => j.source));
    // Generične povezave in več zapisov istega vira niso dokaz istega razpisa.
    if (names.size < 2 || names.size !== list.length) continue;
    for (const j of list) covered.add(j.id);
  }
  return sources.map(s => {
    const entries = jobs.filter(j => j.source === s.name);
    const overlap = entries.filter(j => covered.has(j.id)).length;
    return { id: s.id, count: entries.length, overlap, notProvenDuplicate: entries.length - overlap };
  });
}

export function mergeFullCapture(sources, results, baseline = {}, now = new Date().toISOString()) {
  if (!validDate(now) || sources.length !== results.length) throw Error('Neveljaven zajem');
  const oldSources = new Map((baseline.sources || []).map(s => [s.id, s]));
  const oldJobs = new Map();
  for (const job of baseline.jobs || []) {
    if (!oldJobs.has(job.source)) oldJobs.set(job.source, []);
    oldJobs.get(job.source).push(job);
  }
  const failed = results.filter(r => r.status !== 'fulfilled');
  // Prva objava brez predhodnega veljavnega posnetka je lahko le popolna.
  // Ob okvari javnega posnetka ne smemo izgubiti zadnjih oglasov neuspešnih virov.
  if (failed.length && (!Array.isArray(baseline.sources) || !Array.isArray(baseline.jobs) ||
      !validDate(baseline.checkedAt) || !baseline.jobs.length))
    throw Error('Delni zajem brez veljavnega predhodnega posnetka; objava ustavljena');
  const fresh = results.filter(r => r.status === 'fulfilled');
  if (!fresh.length || !fresh.some(r => r.value.length)) throw Error('Noben svež oglas; objava ustavljena');
  const rows = [], all = [];
  sources.forEach((source, i) => {
    const r = results[i], old = oldSources.get(source.id), ok = r.status === 'fulfilled';
    const oldSuccess = [old?.lastSuccessAt, old?.lastCheckedAt,
      old?.status === 'live' ? (baseline.lastFullCheckedAt || baseline.checkedAt) : ''].find(validDate) || '';
    const saved = old && old.name === source.name ? validateJobs(source, oldJobs.get(source.name) || []) : [];
    const items = ok ? validateJobs(source, r.value) : saved;
    all.push(...items);
    const prev = old?.captureStats || {};
    const stats = {
      runs: count(prev.runs) + 1,
      successes: count(prev.successes) + Number(ok),
      failures: count(prev.failures) + Number(!ok),
      retries: count(prev.retries) + Math.max(0, r.attempts - 1),
      consecutiveFailures: ok ? 0 : count(prev.consecutiveFailures) + 1,
      consecutiveEmpty: ok ? (items.length ? 0 : count(prev.consecutiveEmpty) + 1) : count(prev.consecutiveEmpty),
    };
    rows.push({ ...(old || {}), ...source, status: ok ? 'live' : old && (oldSuccess || saved.length) ? 'stale' : 'error',
      count: items.length, lastAttemptAt: r.finishedAt || now, lastSuccessAt: ok ? (r.finishedAt || now) : oldSuccess,
      lastCheckedAt: ok ? (r.finishedAt || now) : oldSuccess,
      lastAttempts: r.attempts, failureKind: ok ? null : r.kind,
      ...(ok ? { detailProgress: r.value?.captureProgress || null } : {}),
      captureStats: stats });
  });
  const jobs = markLikelyDuplicates([...new Map(all.map(j => [j.id, j])).values()]);
  const audit = auditSourceOverlap(jobs, rows);
  const grouped = new Map();
  for (const j of jobs) if (j.duplicateGroup) grouped.set(j.source, (grouped.get(j.source) || 0) + 1);
  rows.forEach((s, i) => {
    s.count = audit[i].count;
    s.likelyDuplicates = grouped.get(s.name) || 0;
    s.overlap = audit[i].overlap;
    s.notProvenDuplicate = audit[i].notProvenDuplicate;
  });
  const captureSummary = {
    total: rows.length, successful: fresh.length, failed: failed.length,
    retried: results.filter(r => r.attempts > 1).length,
    recovered: results.filter(r => r.attempts > 1 && r.status === 'fulfilled').length,
    freshJobs: rows.filter(s => s.status === 'live').reduce((n, s) => n + s.count, 0),
    retainedJobs: rows.filter(s => s.status === 'stale').reduce((n, s) => n + s.count, 0),
  };
  return { jobs, sources: rows, captureSummary, checkedAt: now, lastFullCheckedAt: now,
    lastAllSourcesSuccessfulAt: failed.length ? (baseline.lastAllSourcesSuccessfulAt ||
      (baseline.sources?.every(s => s.status === 'live') ? baseline.lastFullCheckedAt || baseline.checkedAt : '') || '') : now,
    captureMode: 'full' };
}
