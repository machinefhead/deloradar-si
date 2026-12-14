// Ciljni zajem: ohrani vse tuje vire in njihove statistike iz javnega posnetka.
import { markLikelyDuplicates } from './duplicates.js';
import { auditSourceOverlap } from './resilient-capture.js';
import { MJOB_SOURCE, MJOB_URL } from './mjob.js';
import { KRKA_SOURCE, KRKA_URL } from './krka.js';
import { TELEKOM_SOURCE, TELEKOM_URL } from './telekom.js';
import { A1_SOURCE, A1_URL } from './a1.js';
import { PETROL_SOURCE, PETROL_URL } from './petrol.js';
import { T2_SOURCE, T2_URL } from './t2.js';
import { NOVARTIS_SOURCE, NOVARTIS_URL } from './novartis.js';
import { TRENKWALDER_SOURCE, TRENKWALDER_URL } from './trenkwalder-search.js';
import { MANPOWER_SOURCE, MANPOWER_URL } from './manpower.js';

function mergeSourceSnapshot(baseline, result, target, now) {
  if (!Array.isArray(baseline?.jobs) || !baseline.jobs.length ||
      !Array.isArray(baseline.sources) || !baseline.sources.length ||
      !Array.isArray(baseline.planned) || !Number.isFinite(Date.parse(baseline.checkedAt))) {
    throw Error('Ciljni zajem: javni posnetek ni popoln');
  }
  if (!Array.isArray(result?.jobs) || !result.jobs.length || !result.progress ||
      !Number.isFinite(Date.parse(now))) throw Error('Ciljni zajem: novi vir ni uspešno vrnil podatkov');
  if (baseline.sources.some(source => source.name === target.name && source.id !== target.id)) {
    throw Error('Ciljni zajem: ime vira je že uporabljeno');
  }
  const existing = baseline.jobs.filter(job => job.source !== target.name);
  const ids = new Set(existing.map(job => job.id));
  for (const job of result.jobs) {
    if (!target.validate(job) || job.source !== target.name || !job.title || !job.company ||
        (!target.allowMissingLocation && !job.location) || (!target.allowMissingDescription && !job.description) ||
        ids.has(job.id)) throw Error('Ciljni zajem: neveljaven ali podvojen oglas');
    ids.add(job.id);
  }
  if (ids.size !== existing.length + result.jobs.length) {
    throw Error('Ciljni zajem: izvorni posnetek ima podvojene ID-je');
  }
  const jobs = markLikelyDuplicates([...existing, ...result.jobs]);
  const duplicates = new Map();
  for (const job of jobs) if (job.duplicateGroup) {
    duplicates.set(job.source, (duplicates.get(job.source) || 0) + 1);
  }
  const olderSource = baseline.sources.find(source => source.id === target.id);
  const oldStats = olderSource?.captureStats || {};
  const counter = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const newSource = { ...olderSource,
    id: target.id, name: target.name, url: target.url,
    status: 'live', count: result.jobs.length, likelyDuplicates: duplicates.get(target.name) || 0,
    [target.id]: result.progress,
    ...(target.detailProgress ? { detailProgress: result.progress } : {}),
    lastAttemptAt: now, lastSuccessAt: now, lastCheckedAt: now,
    lastAttempts: 1, failureKind: null,
    captureStats: {
      runs: counter(oldStats.runs) + 1,
      successes: counter(oldStats.successes) + 1,
      failures: counter(oldStats.failures),
      retries: counter(oldStats.retries),
      consecutiveFailures: 0,
      consecutiveEmpty: 0,
    },
  };
  const sources = baseline.sources.some(source => source.id === target.id)
    ? baseline.sources.map(source => source.id === target.id
      ? newSource : { ...source, likelyDuplicates: duplicates.get(source.name) || 0 })
    : [...baseline.sources.map(source => ({ ...source, likelyDuplicates: duplicates.get(source.name) || 0 })), newSource];
  // Dvojniki in medportalska prekrivanja se spremenijo tudi pri drugih virih.
  // Vselej jih ponovno izračunamo iz dejansko objavljenih oglasov.
  const overlap = auditSourceOverlap(jobs, sources);
  for (let i = 0; i < sources.length; i++) {
    sources[i].overlap = overlap[i].overlap;
    sources[i].notProvenDuplicate = overlap[i].notProvenDuplicate;
  }
  // Drugi metapodatki, preverjeni URL-ji, statusi in števci ostanejo enaki.
  for (const old of baseline.sources.filter(s => s.id !== target.id)) {
    const next = sources.find(s => s.id === old.id);
    if (!next || next.status !== old.status || next.count !== old.count || next.url !== old.url) {
      throw Error('Ciljni zajem: poskus spremembe drugega vira');
    }
  }
  return { ...baseline, jobs, sources,
    planned: baseline.planned.filter(p => !['Careerjet', 'SPAR Slovenija', 'HOFER Slovenija',
      'Zaposlitev.net', 'Iskra', target.name, ...target.plannedNames].includes(p.name)),
    discovery: result.state ? { ...baseline.discovery, [target.id]: result.state } : baseline.discovery,
    lastFullCheckedAt: baseline.lastFullCheckedAt || baseline.checkedAt,
    captureMode: 'incremental', lastUpdatedSources: [target.id], checkedAt: now,
    // Predhodni povzetek celotnega zajema se ne sme predstavljati kot
    // rezultat sveže ciljne posodobitve. Ohranimo ga z ločenim imenom.
    lastFullCaptureSummary: baseline.captureMode === 'incremental'
      ? baseline.lastFullCaptureSummary
      : baseline.captureSummary,
    captureSummary: {
      total: 1, successful: 1, failed: 0, retried: 0, recovered: 0,
      freshJobs: result.jobs.length, retainedJobs: existing.length,
    },
  };
}

export function mergeMjobSnapshot(baseline, result, now = new Date().toISOString()) {
  if (!result?.state?.checkedAt) throw Error('Ciljni zajem: novi vir ni uspešno vrnil podatkov');
  return mergeSourceSnapshot(baseline, result, { id: 'mjob', name: MJOB_SOURCE, url: MJOB_URL,
    plannedNames: [], validate: job => /^mjob:\d{4,9}$/.test(job.id) &&
      job.url === MJOB_URL + '/podrobnosti/' + job.id.slice(5) }, now);
}

export function mergeManpowerSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, {
    id: 'manpower', name: MANPOWER_SOURCE, url: MANPOWER_URL,
    plannedNames: [], detailProgress: true,
    validate(job) {
      try {
        const url = new URL(job.url);
        return /^manpower:\d{4,12}$/.test(job.id) &&
          url.origin === 'https://www.manpower.si' &&
          /^\/sl\/job-posts\/[a-z0-9/-]+$/i.test(url.pathname) &&
          !url.search && !url.hash;
      } catch {
        return false;
      }
    },
  }, now);
}

export function mergeOptiusSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, {
    id: 'optius', name: 'Optius',
    url: 'https://www.optius.com/iskalci/prosta-delovna-mesta/',
    plannedNames: [], detailProgress: true, allowMissingLocation: true, allowMissingDescription: true,
    validate(job) {
      try {
        const url = new URL(job.url);
        return job.id === 'optius:' + job.url &&
          url.protocol === 'https:' && url.origin === 'https://www.optius.com' &&
          url.pathname.length > 1 && !url.hash;
      } catch {
        return false;
      }
    },
  }, now);
}

export function mergeKrkaSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, { id: 'krka', name: KRKA_SOURCE, url: KRKA_URL,
    plannedNames: ['Krka'], validate: job => /^krka:\d{3,9}$/.test(job.id) &&
      job.url === `https://krka.csod.com/ux/ats/careersite/13/home/requisition/${job.id.slice(5)}?c=krka&lang=sl-SI` }, now);
}

export function mergeTelekomSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, { id: 'telekom', name: TELEKOM_SOURCE, url: TELEKOM_URL,
    plannedNames: [], validate: job => /^telekom:\d{8,12}$/.test(job.id) &&
      new URL(job.url).origin === 'https://zaposlitev.telekom.si' &&
      new URL(job.url).pathname.endsWith(`/${job.id.slice(8)}/`) }, now);
}

export function mergeA1Snapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, { id: 'a1', name: A1_SOURCE, url: A1_URL,
    plannedNames: [], validate: job => /^a1:\d{2,8}$/.test(job.id) &&
      /^https:\/\/jobs\.a1\.com\/sl\/jobs\/job\/\d{2,8}-[^/]+\/?$/i.test(job.url) &&
      new URL(job.url).pathname.match(/^\/sl\/jobs\/job\/(\d{2,8})-/)?.[1] === job.id.slice(3) }, now);
}

export function mergePetrolSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, { id: 'petrol', name: PETROL_SOURCE, url: PETROL_URL,
    plannedNames: ['Petrol'], validate: job => /^petrol:a0N[A-Za-z0-9]{8,18}$/.test(job.id) &&
      job.url === `https://www.petrol.eu/sl/prosto-delovno-mesto/${job.id.slice(7)}.html` }, now);
}

export function mergeT2Snapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, { id: 't2', name: T2_SOURCE, url: T2_URL,
    plannedNames: [], validate: job => /^t2:prosto-delovno-mesto-[a-z0-9-]{8,100}$/.test(job.id) &&
      job.url === `https://www.t-2.net/${job.id.slice(3)}` }, now);
}

export function mergeNovartisSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, {
    id: 'novartis', name: NOVARTIS_SOURCE, url: NOVARTIS_URL,
    plannedNames: ['Novartis', 'Novartis Slovenija'],
    validate: job => /^novartis:\d{6,12}$/.test(job.id) &&
      /^https:\/\/www\.novartis\.com\/si-sl\/careers\/career-search\/job\/details\/req-\d{6,12}-[a-z0-9-]+\/?$/i.test(job.url) &&
      job.url.match(/\/req-(\d{6,12})-/i)?.[1] === job.id.slice(9),
  }, now);
}


// Ciljni Trenkwalder zajem. Vsi drugi portali in čas zadnjega polnega zajema ostanejo nespremenjeni.
export function mergeTrenkwalderSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, {
    id: 'trenkwalder', name: TRENKWALDER_SOURCE, url: TRENKWALDER_URL,
    plannedNames: [], allowMissingLocation: true, allowMissingDescription: true,
    validate(job) {
      try {
        const url = new URL(job.url);
        return job.id === `trenkwalder:${job.url}` &&
          url.origin === 'https://si.trenkwalder.com' &&
          /^\/jobs\/a0t[a-z0-9]{12,20}$/i.test(url.pathname) &&
          Boolean(job.description || job.requirements);
      } catch {
        return false;
      }
    },
  }, now);
}

// Izoliran EURES zajem. Drugi portali ostanejo dobesedno nespremenjeni,
// nove preverjene ID-je in čas dejanskega iskanja ohranimo v discovery.
export function mergeEuresSnapshot(baseline, result, now = new Date().toISOString()) {
  if (!result?.checkedAt || typeof result.checkedAt !== 'object' ||
      !result.stats) throw Error('EURES: manjka preverjena evidenca ciljne posodobitve');
  const verified = (result.jobs || []).filter(job =>
    Boolean(job.company && job.description && job.title && job.location));
  const merged = mergeSourceSnapshot(baseline, {
    jobs: verified, progress: result.stats,
  }, {
    id: 'eures', name: 'EURES',
    url: 'https://europa.eu/eures/portal/jv-se/search?locationCodes=si&lang=sl',
    plannedNames: ['EURES (Slovenija)'],
    validate: job => /^eures:[A-Za-z0-9_-]{8,180}$/.test(job.id) &&
      job.url === 'https://europa.eu/eures/portal/jv-se/jv-details/' +
        encodeURIComponent(job.id.slice(6)) + '?lang=sl',
  }, now);
  return { ...merged, discovery: { ...merged.discovery,
    euresSearchAt: now, euresCheckedAt: result.checkedAt } };
}

export function mergeDmSnapshot(baseline, result, now = new Date().toISOString()) {
  return mergeSourceSnapshot(baseline, result, { id: 'dm', name: 'dm Slovenija', url: 'https://www.dm-jobs.si/job-listing/', plannedNames: [], allowMissingDescription: true, allowMissingLocation: true, validate: job => /^dm:\d{3,10}$/.test(job.id) && /^https:\/\/www\.dm-jobs\.si\/job\/[^/]+\/\d{3,10}\/?$/.test(job.url) && new URL(job.url).pathname.split('/').filter(Boolean).at(-1) === job.id.slice(3) }, now);
}
