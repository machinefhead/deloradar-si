import { randomUUID } from 'node:crypto';
import { extractEuresZrszCandidate, planZrszEuresMatches } from './zrsz-eures-map.js';

const API = 'https://europa.eu/eures/api/jv-searchengine/public';
const SEARCH_URL = API + '/jv-search/search';

function searchBody(page, resultsPerPage, sessionId) {
  return {
    page, resultsPerPage, sortSearch: 'MOST_RECENT', keywords: [],
    publicationPeriod: null, locationCodes: ['si'],
    occupationUris: [], skillUris: [], requiredExperienceCodes: [],
    positionScheduleCodes: [], sectorCodes: [], educationAndQualificationLevelCodes: [],
    positionOfferingCodes: [], euresFlagCodes: [], otherBenefitsCodes: [],
    requiredLanguages: [], minNumberPost: null, sessionId,
    userPreferredLanguage: null, requestLanguage: 'sl',
  };
}

async function readJson(response, maxBytes) {
  if (!response.ok) throw Error('EURES: HTTP ' + response.status);
  if (!(response.headers.get('content-type') || '').includes('application/json')) throw Error('EURES: pričakovan JSON');
  if (Number(response.headers.get('content-length')) > maxBytes) throw Error('EURES: prevelik odgovor');
  const text = await response.text();
  if (Buffer.byteLength(text) > maxBytes) throw Error('EURES: prevelik odgovor');
  return JSON.parse(text);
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

async function requestWithRetry(fetchImpl, url, init, maxBytes, wait, retryDelayMs, timeoutMs) {
  // Največ trije ponovni poskusi za začasne 5xx ali omrežne prekinitve.
  // Vsak poskus dobi nov timeout signal; 401/403/429 se ne ponavljajo.
  for (let retry = 0; ; retry++) {
    let response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if ([500, 502, 503, 504].includes(response.status)) {
        if (retry >= 3) return readJson(response, maxBytes);
        const retryAfter = Number(response.headers.get('retry-after'));
        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1000, 30_000)
          : Math.min(retryDelayMs * (2 ** retry), 30_000);
        try { await response.body?.cancel(); } catch {}
        await wait(delay);
        continue;
      }
      return await readJson(response, maxBytes);
    } catch (error) {
      if (!isTransientEuresNetworkError(error) || retry >= 3) throw error;
      try { await response?.body?.cancel(); } catch {}
      await wait(Math.min(retryDelayMs * (2 ** retry), 30_000));
    }
  }
}

function possibleZrszId(record) {
  if (typeof record?.id !== 'string' || !/^[A-Za-z0-9_-]{8,180}$/.test(record.id)) return false;
  const decoded = Buffer.from(record.id.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  // Sufiks označuje vir; sam po sebi NI dokaz, da je oglas iz ZRSZ.
  return /^\d{6,10}(?:-\d{4,10})?\s+\d{1,3}$/.test(decoded);
}

export async function fetchEuresZrszMatches(zrszJobs, options = {}) {
  const { fetchImpl = fetch, pages = 1, startPage = 1, pageSize = 20, detailLimit = 20,
    excludeEuresIds = [],
    concurrency = 2, pauseMs = 250, timeoutMs = 30_000,
    retryDelayMs = 5000, wait = sleep } = options;
  if (![pages, startPage, pageSize, detailLimit, concurrency, pauseMs, timeoutMs].every(Number.isInteger) ||
      pages < 1 || pages > 5 || pageSize < 1 || pageSize > 50 ||
      startPage < 1 || startPage > 100 ||
    detailLimit < 0 || detailLimit > 250 || concurrency < 1 || concurrency > 3 ||
      pauseMs < 0 || pauseMs > 30_000 || timeoutMs < 100 || timeoutMs > 60_000 ||
      !Number.isInteger(retryDelayMs) || retryDelayMs < 0 || retryDelayMs > 30_000 ||
      typeof wait !== 'function') {
    throw Error('EURES: neveljavne omejitve poizvedb');
  }
  if (!Array.isArray(excludeEuresIds)) throw Error('EURES: nepravilni že preverjeni ID-ji');
  const skip = new Set(excludeEuresIds);
  const searchResults = [];
  const sessionId = randomUUID();
  let totalReported = null;
  for (let page = startPage; page < startPage + pages; page++) {
    const payload = await requestWithRetry(fetchImpl, SEARCH_URL, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(searchBody(page, pageSize, sessionId)),
    }, 3_000_000, wait, retryDelayMs, timeoutMs);
    if (!Number.isInteger(payload.numberRecords) || !Array.isArray(payload.jvs)) throw Error('EURES: nepopoln seznam');
    totalReported = payload.numberRecords;
    searchResults.push(...payload.jvs);
    if (!payload.jvs.length) break;
  }
  const unique = [...new Map(searchResults.filter(possibleZrszId).map(record => [record.id, record])).values()];
  const selected = unique.filter(item => !skip.has(item.id)).slice(0, detailLimit);
  const details = [];
  const errors = [];
  let index = 0;
  async function worker() {
    while (index < selected.length) {
      const item = selected[index++];
      try {
        const url = API + '/jv/id/' + encodeURIComponent(item.id) + '?requestLang=sl';
        const data = await requestWithRetry(fetchImpl, url, {
          method: 'GET', headers: { accept: 'application/json' },
        }, 500_000, wait, retryDelayMs, timeoutMs);
        if (data.id !== item.id) throw Error('EURES: ID se ne ujema');
        // Samo izvorni identifikatorji, brez opisa in kontaktnih podatkov.
        details.push({ id: data.id, source: data.source,
          reference: data.reference, documentId: data.documentId });
      } catch (error) {
        errors.push({ id: item.id, reason: String(error.message).slice(0, 90) });
      }
      if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, selected.length) }, worker));
  const plan = planZrszEuresMatches(zrszJobs, details);
  return {
    ...plan,
    stats: { ...plan.stats, totalReported, startPage, pagesRequested: pages,
      searchReturned: searchResults.length, skippedKnown: unique.length - unique.filter(item => !skip.has(item.id)).length,
      numericCandidatesInSearch: unique.length, detailsAttempted: selected.length,
      detailsFetched: details.length, detailsFailed: errors.length,
      checkedZrszSource: details.filter(x => x.source === 'ZRSZ').length },
    errors,
  };
}
