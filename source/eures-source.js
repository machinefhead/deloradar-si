import { randomUUID } from 'node:crypto';
import { readableJobText } from './job-details.js';

const BASE = 'https://europa.eu/eures/api/jv-searchengine/public';
const SEARCH = BASE + '/jv-search/search';

function payload(page, resultsPerPage, sessionId) {
  return { page, resultsPerPage, sortSearch: 'MOST_RECENT', keywords: [],
    publicationPeriod: null, locationCodes: ['si'],
    occupationUris: [], skillUris: [], requiredExperienceCodes: [], positionScheduleCodes: [],
    sectorCodes: [], educationAndQualificationLevelCodes: [], positionOfferingCodes: [],
    euresFlagCodes: [], otherBenefitsCodes: [], requiredLanguages: [],
    minNumberPost: null, sessionId, userPreferredLanguage: null, requestLanguage: 'sl' };
}

async function json(response, limit = 3_000_000) {
  if (!response.ok) throw Error('EURES HTTP ' + response.status);
  if (!(response.headers.get('content-type') || '').includes('json')) throw Error('EURES: odgovor ni JSON');
  if (Number(response.headers.get('content-length')) > limit) throw Error('EURES: odgovor je prevelik');
  const raw = await response.text();
  if (Buffer.byteLength(raw) > limit) throw Error('EURES: odgovor je prevelik');
  return JSON.parse(raw);
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const TRANSIENT_EURES_NETWORK_CODES = new Set([
  'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'ECONNREFUSED',
  'EHOSTUNREACH', 'ENETUNREACH', 'EPIPE',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET',
]);

function isTransientEuresNetworkError(error) {
  for (let current = error, depth = 0; current && depth < 4; current = current.cause, depth++) {
    if (current.name === 'TimeoutError' || TRANSIENT_EURES_NETWORK_CODES.has(current.code)) return true;
  }
  return false;
}

async function requestEuresJson(fetchImpl, url, init, limit, wait, retryDelayMs) {
  // Največ trije ponovni poskusi za začasne 5xx ali omrežne prekinitve.
  // Vsak poskus dobi nov timeout signal; 401/403/429 se ne ponavljajo.
  for (let retry = 0; ; retry++) {
    let response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(30_000) });
      if ([500, 502, 503, 504].includes(response.status)) {
        if (retry >= 3) return json(response, limit);
        const retryAfter = Number(response.headers.get('retry-after'));
        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1000, 30_000)
          : Math.min(retryDelayMs * (2 ** retry), 30_000);
        try { await response.body?.cancel(); } catch {}
        await wait(delay);
        continue;
      }
      return await json(response, limit);
    } catch (error) {
      if (!isTransientEuresNetworkError(error) || retry >= 3) throw error;
      try { await response?.body?.cancel(); } catch {}
      await wait(Math.min(retryDelayMs * (2 ** retry), 30_000));
    }
  }
}

export function euresSourceHint(id) {
  if (!/^[\w-]{8,180}$/.test(String(id || ''))) return '';
  const decoded = Buffer.from(id, 'base64url').toString('utf8');
  const match = decoded.match(/\s(\d{1,3})$/);
  return match?.[1] || '';
}

export function normalizeEuresJob(hit, detail, now = Date.now()) {
  if (!hit?.id || hit.id !== detail?.id || detail.source === 'ZRSZ') return null;
  const profiles = Object.values(detail.jvProfiles || {});
  const profile = detail.jvProfiles?.sl || profiles[0] || {};
  const siLocations = (profile.locations || []).filter(x => String(x.countryCode).toLowerCase() === 'si');
  if (!siLocations.length || !Object.keys(hit.locationMap || {}).some(x => x.toLowerCase() === 'si')) return null;
  const title = readableJobText(profile.title || hit.title);
  if (!title) return null;
  const cities = [...new Set(siLocations.map(x => readableJobText(x.cityName || '').trim())
    .filter(x => x && !/^slovenija$/i.test(x)))];
  const city = cities.join(', ');
  const description = readableJobText(profile.description || hit.description);
  const deadlineStamp = profile.lastApplicationDate === null || profile.lastApplicationDate === undefined
    ? NaN : Number(profile.lastApplicationDate);
  const deadline = Number.isFinite(deadlineStamp) && deadlineStamp >= Date.UTC(2000, 0, 1) &&
    deadlineStamp <= Date.UTC(2100, 0, 1) ? new Date(deadlineStamp).toISOString().slice(0, 10) : '';
  if (deadline && Date.parse(deadline + 'T23:59:59Z') < now) return null;
  const parsedDate = Number(hit.creationDate);
  const date = Number.isFinite(parsedDate) && !Number.isNaN(new Date(parsedDate).getTime())
    ? new Date(parsedDate).toISOString() : '';

  // Izključno javni, neosebni podatki iz uradnega profila; kod ne prevajamo
  // po občutku in ne hranimo personContacts/applicationInstructions.
  const attrs = {};
  const code = value => typeof value === 'string' && /^[a-z0-9_-]{1,80}$/i.test(value) ? value : '';
  const arrayCodes = values => Array.isArray(values) ? [...new Set(values.map(code).filter(Boolean))].slice(0,30) : [];
  const schedules = arrayCodes(profile.positionScheduleCodes);
  if (schedules.length) {
    attrs.positionScheduleCodes = schedules;
    if (schedules.includes('fulltime')) attrs.workHours = 'Polni delovni čas';
    else if (schedules.includes('parttime')) attrs.workHours = 'Krajši delovni čas';
  }
  const offer = code(profile.positionOfferingCode);
  if (offer) {
    attrs.employmentType = offer; // izvorna EURES koda, ne domnevni slovenski prevod
    attrs.employmentTypeCode = offer;
  }
  const count = profile.numberOfPosts;
  if (Number.isSafeInteger(count) && count > 0 && count <= 10000) attrs.openPositions = count;
  const period = profile.employmentPeriod && typeof profile.employmentPeriod === 'object' ?
    profile.employmentPeriod : {};
  const periodDescription = readableJobText(period.periodDescription || '').slice(0,240);
  if (periodDescription) attrs.contractDuration = periodDescription;
  const validEpoch = ms => Number.isFinite(ms) && ms >= Date.UTC(2000,0,1) && ms <= Date.UTC(2100,0,1);
  if (validEpoch(period.startDate)) attrs.employmentStartDate = new Date(period.startDate).toISOString().slice(0,10);
  if (validEpoch(period.endDate)) attrs.employmentEndDate = new Date(period.endDate).toISOString().slice(0,10);
  const qualification = code(profile.requiredQualificationLevelCode);
  if (qualification) attrs.educationLevelCode = qualification;
  const languages = arrayCodes(profile.workingLanguageCodes);
  if (languages.length) attrs.workingLanguages = languages;
  const licenceCodes = arrayCodes(profile.requiredDrivingLicenses);
  if (licenceCodes.length) attrs.drivingLicenceCodes = licenceCodes;
  if (typeof profile.immediateStartIndicator === 'boolean') attrs.immediateStart = profile.immediateStartIndicator;
  const pay = profile.offeredRemunerationPackage && typeof profile.offeredRemunerationPackage === 'object' ?
    profile.offeredRemunerationPackage : {};
  const salaryBasis = code(pay.remunerationBasisCode);
  if (salaryBasis) attrs.remunerationBasisCode = salaryBasis;

  // Le dejansko objavljeni pozitivni zneski; null/0 nikoli ne pomenijo plače.
  const positiveAmount = value => {
    if (value === null || value === undefined || value === '' ||
        (typeof value !== 'number' && typeof value !== 'string')) return null;
    const number = Number(value);
    return Number.isFinite(number) && number > 0 && number <= 100000000 ? number : null;
  };
  for (const entry of Array.isArray(pay.salaries) ? pay.salaries : []) {
    if (!entry || typeof entry !== 'object') continue;
    const min = positiveAmount(entry.minimumSalary);
    const max = positiveAmount(entry.maximumSalary);
    const reference = positiveAmount(entry.referenceSalary);
    if (min === null && max === null && reference === null) continue;
    const salary = {};
    const currency = code(entry.currencyCode);
    const unit = code(entry.payingIntervalCode);
    if (currency) salary.currency = currency.toUpperCase();
    if (unit) salary.unit = unit;
    if (min !== null) salary.minValue = min;
    if (max !== null) salary.maxValue = max;
    if (reference !== null) salary.value = reference;
    attrs.salary = salary;
    const type = code(entry.remunerationTypeCode);
    if (type) attrs.salaryTypeCode = type;
    break;
  }

  const publicText = value => readableJobText(value || '').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'')
    .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g,'').trim();
  const benefits = (Array.isArray(pay.benefitsSummaries) ? pay.benefitsSummaries : [])
    .map(item => publicText(item?.otherBenefit?.description).slice(0,1800)).filter(Boolean);
  if (benefits.length) attrs.benefits = [...new Set(benefits)].join('\n').slice(0,3500);
  // Zneskov ne sklepamo iz prisotnosti polja 'salaries': pogosto vsebuje samo null.

  return { id: 'eures:' + hit.id, source: 'EURES', title,
    company: readableJobText(profile.employer?.name || hit.employer?.name || ''),
    location: city || 'Slovenija (kraj ni naveden)',
    ...(cities.length ? { locations: cities } : {}),
    locationConfidence: city ? 'city-confirmed' : 'country-only',
    ...(deadline ? { deadline } : {}),
    date: Number.isFinite(Date.parse(date)) ? date : '',
    url: 'https://europa.eu/eures/portal/jv-se/jv-details/' + encodeURIComponent(hit.id) + '?lang=sl',
    ...(description ? { description, summary: description.slice(0, 500) } : {}),
    ...attrs,
    euresSource: String(detail.source || ''), euresReference: String(detail.reference || '') };
}

function norm(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function locationIsSpecific(value) {
  const clean = norm(value);
  return clean.length >= 3 && clean !== 'slovenija' &&
    !/slovenija kraj ni naveden|kraj ni naveden/.test(clean);
}

function locationsOverlap(a, b) {
  const parts = value => String(value || '').split(',').map(norm).filter(locationIsSpecific);
  const aPlaces = parts(a), bPlaces = parts(b);
  return aPlaces.some(x => bPlaces.some(y =>
    x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ')));
}

export function excludeExistingEures(jobs, existingJobs = []) {
  const known = new Map();
  const group = j => [norm(j.title), norm(j.company)].join('|');
  for (const job of existingJobs) {
    const key = group(job);
    if (!known.has(key)) known.set(key, []);
    known.get(key).push(job);
  }
  const unique = [], overlaps = [];
  for (const job of jobs) {
    const key = group(job), peers = known.get(key) || [];
    const repeated = norm(job.company).length >= 3 && peers.some(old =>
      !locationIsSpecific(job.location) || !locationIsSpecific(old.location) ||
      locationsOverlap(old.location, job.location));
    if (repeated) overlaps.push(job);
    else {
      unique.push(job);
      known.set(key, [...peers, job]);
    }
  }
  return { unique, overlaps };
}

// Na enem HTTP pregledu vse javne EURES kandidate primerjamo s potrjenimi
// oglasi v zadnjem posnetku. Že preverjenemu oglasu ne zahtevamo podrobnosti
// znova, dokler je v aktualnem iskalnem seznamu in mlajši od 14 dni.
export function planEuresDetails(hits, previousJobs = [], maxDetails = 50,
  now = Date.now(), maxAgeMs = 14 * 86400_000, previousCheckedAt = {}) {
  if (!Array.isArray(hits) || !Array.isArray(previousJobs) ||
      !Number.isInteger(maxDetails) || maxDetails < 0 || maxDetails > 4000 ||
      !Number.isFinite(now) || !Number.isFinite(maxAgeMs) || maxAgeMs <= 0 ||
      !previousCheckedAt || typeof previousCheckedAt !== 'object' ||
      Array.isArray(previousCheckedAt)) {
    throw Error('EURES: neveljaven načrt postopnega zajema');
  }
  const known = new Map(previousJobs.filter(job =>
    job?.source === 'EURES' && typeof job.id === 'string' &&
    job.id.startsWith('eures:')).map(job => [job.id.slice(6), job]));
  const validHits = [...new Map(hits.filter(hit => hit?.id &&
    euresSourceHint(hit.id) !== '14').map(hit => [hit.id, hit])).values()];
  const fresh = [], dueRefresh = [], reused = [];
  let suppressedRecentlyChecked = 0;
  // Podrobnost, ki je že bila prebrana, a se ni objavila (npr. dvojnik
  // MojeDelo ali neustrezen kraj), ne sme vsakič porabiti nove kvote.
  const checkedTtlMs = 7 * 86400_000;
  for (const hit of validHits) {
    const prior = known.get(hit.id);
    const checkedAt = Date.parse(prior?.euresFetchedAt || '');
    const age = now - checkedAt;
    const validDeadline = !prior?.deadline ||
      (Number.isFinite(Date.parse(prior.deadline + 'T23:59:59Z')) &&
       Date.parse(prior.deadline + 'T23:59:59Z') >= now);
    if (!prior) {
      const verifiedAt = Date.parse(previousCheckedAt[hit.id] || '');
      if (Number.isFinite(verifiedAt) && now >= verifiedAt &&
          now - verifiedAt < checkedTtlMs) suppressedRecentlyChecked++;
      else fresh.push(hit);
    }
    else if (!validDeadline) continue;
    else if (Number.isFinite(checkedAt) && age >= 0 && age < maxAgeMs &&
      prior.url === 'https://europa.eu/eures/portal/jv-se/jv-details/' +
        encodeURIComponent(hit.id) + '?lang=sl') reused.push(prior);
    else dueRefresh.push(hit);
  }
  // 75 % podrobnosti namenimo še neobdelanim; 25 % starejšim, kadar so na voljo.
  const refreshBudget = Math.min(dueRefresh.length,
    fresh.length ? Math.floor(maxDetails / 4) : maxDetails);
  const selected = [...fresh.slice(0, maxDetails - refreshBudget),
    ...dueRefresh.slice(0, refreshBudget)];
  return { selected, reused,
    stats: { available: validHits.length, freshCandidates: fresh.length,
      dueRefresh: dueRefresh.length, reused: reused.length,
      selectedFresh: Math.min(fresh.length, maxDetails - refreshBudget),
      selectedRefresh: Math.min(dueRefresh.length, refreshBudget),
      suppressedRecentlyChecked } };
}

// GitHub Actions teče dvakrat dnevno. EURES-ova celotna poizvedba je dražja,
// zato rezultat z zadnje uspešne objave uporabimo največ še en naslednji zagon.
export function reuseRecentEuresJobs(previousJobs, now = Date.now(), maxAgeMs = 20 * 3600000,
  lastSearchAt = '') {
  if (!Array.isArray(previousJobs) || !Number.isFinite(now) ||
      !Number.isFinite(maxAgeMs) || maxAgeMs <= 0) return [];
  const items = previousJobs.filter(job => job?.source === 'EURES');
  const searchAt = Date.parse(lastSearchAt);
  if (Number.isFinite(searchAt) &&
      (searchAt > now || now - searchAt >= maxAgeMs)) return [];
  if (!items.length || items.some(job => {
    const fetchedAt = Date.parse(job.euresFetchedAt || '');
    const allowedAge = Number.isFinite(searchAt) ? 14 * 86400_000 : maxAgeMs;
    return !Number.isFinite(fetchedAt) || fetchedAt > now || now - fetchedAt >= allowedAge;
  })) return [];
  return items.filter(job => !job.deadline ||
    (Number.isFinite(Date.parse(job.deadline + 'T23:59:59Z')) &&
     Date.parse(job.deadline + 'T23:59:59Z') >= now)).map(job => ({ ...job }));
}

export async function fetchEuresAdditional(options = {}) {
  const { fetchImpl = fetch, pages = 1, startPage = 1, pageSize = 50,
    maxDetails = 50, concurrency = 2, searchConcurrency = 1, pauseMs = 200,
    retryDelayMs = 5000, wait = sleep, sessionId = randomUUID(),
    existingJobs = [], previousCheckedAt = {}, now = Date.now() } = options;
  if (![pages, startPage, pageSize, maxDetails, concurrency, searchConcurrency, pauseMs, retryDelayMs].every(Number.isInteger) ||
    pages < 1 || pages > 65 || startPage < 1 || startPage > 65 || startPage + pages - 1 > 65 ||
    pageSize < 1 || pageSize > 50 || maxDetails < 0 || maxDetails > 4000 ||
    concurrency < 1 || concurrency > 3 || searchConcurrency < 1 || searchConcurrency > 6 ||
    pauseMs < 0 || pauseMs > 10000 || retryDelayMs < 0 || retryDelayMs > 30000 ||
    typeof wait !== 'function' || typeof sessionId !== 'string' ||
    !/^[A-Za-z0-9._-]{8,100}$/.test(sessionId) || !Array.isArray(existingJobs) ||
    !Number.isFinite(now) || !previousCheckedAt ||
    typeof previousCheckedAt !== 'object' || Array.isArray(previousCheckedAt)) {
    throw Error('EURES: neveljavne meje poizvedb');
  }
  const searchHits = [];
  let totalReported = null;
  const startedAt = Date.now();
  for (let p = startPage; p < startPage + pages; p += searchConcurrency) {
    const batch = Array.from({ length: Math.min(searchConcurrency, startPage + pages - p) }, (_, i) => p + i);
    const results = await Promise.all(batch.map(async page => {
      try {
        return await requestEuresJson(fetchImpl, SEARCH, {
          method: 'POST',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify(payload(page, pageSize, sessionId)),
        }, 3_000_000, wait, retryDelayMs);
      } catch (error) {
        throw new Error('EURES: iskalna stran ' + page + ' ni uspela: ' +
          String(error?.message || error).slice(0, 120), { cause: error });
      }
    }));
    for (const result of results) {
      if (!Array.isArray(result.jvs) || !Number.isInteger(result.numberRecords)) throw Error('EURES: neveljaven seznam');
      searchHits.push(...result.jvs);
      totalReported = result.numberRecords;
    }
    if (results.some(result => result.jvs.length < pageSize)) break;
  }
  // Najprej še neobdelani oglasi, nato omejene osvežitve starejših.
  // Upoštevamo samo kandidate v svežem iskalnem seznamu in ne ZRSZ-hintov.
  const plan = planEuresDetails(searchHits, existingJobs, maxDetails, now,
    14 * 86400_000, previousCheckedAt);
  const candidates = plan.selected;
  const searchDurationMs = Date.now() - startedAt;
  const jobs = [], errors = [];
  const checkedTtlMs = 7 * 86400_000;
  const activeIds = new Set(searchHits.filter(hit => hit?.id &&
    euresSourceHint(hit.id) !== '14').map(hit => hit.id));
  const checkedAt = Object.fromEntries(Object.entries(previousCheckedAt).filter(([id, value]) => {
    const parsed = Date.parse(value);
    return activeIds.has(id) && Number.isFinite(parsed) && parsed <= now &&
      now - parsed < checkedTtlMs;
  }));
  let next = 0, skippedZrsz = 0, skippedLocation = 0, blocked = false;
  async function worker() {
    while (next < candidates.length && !blocked) {
      const hit = candidates[next++];
      try {
        const detail = await requestEuresJson(fetchImpl,
          BASE + '/jv/id/' + encodeURIComponent(hit.id) + '?requestLang=sl', {
            headers: { accept: 'application/json' },
          }, 500_000, wait, retryDelayMs);
        if (detail.id !== hit.id) throw Error('EURES: neujemajoč ID');
        // Preverjeni ID zabeležimo tudi, če je oglas pozneje izločen kot
        // ZRSZ, brez slovenske lokacije ali podvojitev drugega portala.
        checkedAt[hit.id] = new Date(now).toISOString();
        if (detail.source === 'ZRSZ') { skippedZrsz++; continue; }
        const job = normalizeEuresJob(hit, detail);
        if (job) jobs.push(job);
        else skippedLocation++;
      } catch (error) {
        const reason = String(error.message || error).slice(0, 100);
        errors.push({ id: hit.id, reason });
        if (/\b(?:401|403|429|451)\b|too many requests|access denied/i.test(reason))
          blocked = true;
      }
      finally { if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs)); }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, candidates.length) }, worker));
  // Na zavrnitvah ali očitno nepopolnih podrobnostih ohranimo predhodni
  // posnetek vira, ne objavimo napačno skrajšanega seznama.
  if (blocked || (candidates.length >= 10 && errors.length > Math.max(3, Math.floor(candidates.length / 5))))
    throw Error('EURES: nepopoln zajem podrobnosti; ' + errors.length +
      '/' + candidates.length + ' napak' + (blocked ? ' (omejitev dostopa)' : ''));
  const fetchedAt = new Date(now).toISOString();
  const candidatesWithTime = jobs.map(job => ({ ...job, euresFetchedAt: fetchedAt }));
  // Obstoječi EURES se ne smejo izločiti kot dvojniki samih sebe.
  const { unique, overlaps } = excludeExistingEures(
    [...plan.reused, ...candidatesWithTime], existingJobs.filter(j => j.source !== 'EURES'));
  return { jobs: unique, stats: { totalReported, searchHits: searchHits.length,
    searchDurationMs, detailsDurationMs: Date.now() - startedAt - searchDurationMs,
    candidates: candidates.length, candidatesAvailable: plan.stats.available,
    reusedFromSearch: plan.stats.reused,
    skippedPreviouslyChecked: plan.stats.suppressedRecentlyChecked,
    newlySelected: plan.stats.selectedFresh,
    refreshSelected: plan.stats.selectedRefresh, freshPending: Math.max(0,
      plan.stats.freshCandidates - plan.stats.selectedFresh),
    skippedZrsz, skippedLocation, duplicates: overlaps.length, unique: unique.length,
    cityConfirmed: unique.filter(x => x.locationConfidence === 'city-confirmed').length,
    countryOnly: unique.filter(x => x.locationConfidence === 'country-only').length,
    failures: errors.length, startPage, pages }, errors, checkedAt };
}
