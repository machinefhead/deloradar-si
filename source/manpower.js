import { jobPostingDetails, readableJobText } from './job-details.js';

const HOST = 'https://www.manpower.si';
export const MANPOWER_SOURCE = 'Manpower Slovenija';
export const MANPOWER_URL = HOST + '/sl/delovna-mesta';
const LIST = MANPOWER_URL;

const REGION_NAMES = new Map([
  ['gorenjska', 'Gorenjska'], ['goriška', 'Goriška'],
  ['jugovzhodna slovenija', 'Jugovzhodna Slovenija'], ['koroška', 'Koroška'],
  ['obalno-kraška', 'Obalno-kraška'], ['osrednjeslovenska', 'Osrednjeslovenska'],
  ['podravska', 'Podravska'], ['pomurska', 'Pomurska'], ['posavska', 'Posavska'],
  ['primorsko-notranjska', 'Primorsko-notranjska'], ['savinjska', 'Savinjska'],
  ['zasavska', 'Zasavska'],
]);

function onlyJobUrl(path) {
  try {
    const url = new URL(path, HOST);
    return url.origin === HOST && /^\/sl\/job-posts\/[a-z0-9/-]+$/i.test(url.pathname) && !url.search
      ? url.href : null;
  } catch { return null; }
}

function dateISO(date) {
  const match = String(date).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';
  const [day, month, year] = match.slice(1).map(Number);
  const actual = new Date(Date.UTC(year, month - 1, day));
  return actual.getUTCFullYear() === year && actual.getUTCMonth() === month - 1 && actual.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
}

function companyAndLocation(card, description) {
  const region = readableJobText(card.match(/class="job-city[^\"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '');
  const inSummary = description.match(/(?:Lokacija dela|Kraj dela)\s*:\s*([^\n.]{2,70})/i)?.[1]?.trim();
  const location = inSummary && !/\b(regija|tujina)\b/i.test(inSummary) ? inSummary :
    (region ? region + (REGION_NAMES.has(region.toLowerCase().replace(/ regija$/i, '')) ? ' (regija)' : '') : '');
  const mapped = REGION_NAMES.get(region.toLowerCase().replace(/ regija$/i, ''));
  return { company: MANPOWER_SOURCE, location,
    ...(mapped ? { regions: [mapped] } : {}) };
}

export function parseManpowerListings(html) {
  if (typeof html !== 'string' || html.length > 2_000_000) throw Error('Manpower: neveljaven HTML');
  const starts = [...html.matchAll(/<div class="card p-lg-8 p-5 justify-content-between mb-5[^\"]*">/g)];
  return starts.flatMap((found, i) => {
    const card = html.slice(found.index, starts[i + 1]?.index || html.length);
    const id = card.match(/href="\/sl\/job-posts-preview\?job_id=(\d{4,12})&amp;dp=1"/)?.[1] ||
      card.match(/href="\/sl\/job-posts-preview\?job_id=(\d{4,12})&dp=1"/)?.[1];
    const titleLink = card.match(/<a href="(\/sl\/job-posts\/[^\"]+)"[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>/i);
    const url = titleLink && onlyJobUrl(titleLink[1]);
    const title = readableJobText(titleLink?.[2] || '');
    const date = dateISO(card.match(/<span[^>]*>(\d{2}\/\d{2}\/\d{4})<\/span>/)?.[1]);
    if (!id || !url || !title || !date) return [];
    const summary = readableJobText(card.match(/class="text-grey-03 fs-19 lh-25 truncate-multiline"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '');
    const category = readableJobText(card.match(/class="category-item[^\"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1] || '');
    const workplaceType = readableJobText(card.match(/class="job-type[^\"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '');
    return [{ id: 'manpower:' + id, source: 'Manpower Slovenija', title, url, date,
      ...companyAndLocation(card, summary), ...(summary ? { summary, description: summary } : {}),
      ...(category ? { jobCategory: category } : {}), ...(workplaceType ? { workplaceType } : {}) }];
  });
}

function normalizeManpowerTitle(value) {
  return readableJobText(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function stripManpowerContacts(value) {
  return readableJobText(value)
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g, '')
    .replace(/[ \t]{2,}/g, ' ').trim().slice(0, 20_000);
}

function manpowerPostingNodes(value) {
  if (Array.isArray(value)) return value.flatMap(manpowerPostingNodes);
  if (!value || typeof value !== 'object') return [];
  return [value, ...(Array.isArray(value['@graph']) ? value['@graph'].flatMap(manpowerPostingNodes) : [])];
}

function manpowerJobPosting(html, listing) {
  const id = String(listing.id).replace(/^manpower:/, '');
  const scripts = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const postings = scripts.flatMap(match => {
    try { return manpowerPostingNodes(JSON.parse(match[1])); }
    catch { return []; }
  });
  return postings.find(posting => {
    const types = Array.isArray(posting?.['@type']) ? posting['@type'] : [posting?.['@type']];
    if (!types.some(type => String(type || '').toLowerCase() === 'jobposting') ||
        normalizeManpowerTitle(posting.title) !== normalizeManpowerTitle(listing.title)) return false;
    const identifier = posting.identifier && typeof posting.identifier === 'object'
      ? posting.identifier.value || posting.identifier.name || ''
      : posting.identifier || '';
    return !identifier || String(identifier) === id;
  }) || null;
}

function manpowerHeadingSections(html) {
  const start = html.search(/<h1\b/i);
  const scope = start >= 0 ? html.slice(start) : html;
  const headings = [...scope.matchAll(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)];
  const sections = {};
  for (let i = 0; i < headings.length; i++) {
    const label = stripManpowerContacts(headings[i][2]).toLocaleLowerCase('sl');
    if (/^(?:vaši podatki|soglasja|naša prisotnost|footer)\b/.test(label)) break;
    const next = headings[i + 1]?.index ?? scope.length;
    const body = stripManpowerContacts(scope.slice(headings[i].index + headings[i][0].length, next));
    if (!body) continue;
    if (/^opis\b/.test(label)) sections.description = body;
    else if (/^(?:o delovnem mestu|kratek opis)\b/.test(label)) sections.summary = body;
    else if (/naloge|odgovornost/.test(label)) sections.responsibilities = body;
    else if (/zahteve|pričakovanja|izkušnje/.test(label)) sections.requirements = body;
    else if (/ponudba|ugodnosti/.test(label)) sections.benefits = body;
  }
  return sections;
}

export function parseManpowerDetails(html, listing) {
  if (typeof html !== 'string' || html.length > 1_000_000 || !listing?.id || !listing?.title) return null;
  const heading = readableJobText(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '');
  if (!heading || normalizeManpowerTitle(heading) !== normalizeManpowerTitle(listing.title)) return null;

  const posting = manpowerJobPosting(html, listing);
  const schema = posting ? jobPostingDetails(posting) : {};
  const sections = manpowerHeadingSections(html);
  const descriptionParts = [];
  for (const value of [schema.description, sections.description, sections.summary,
    sections.responsibilities, sections.requirements, sections.benefits]) {
    const safe = stripManpowerContacts(value || '');
    if (safe && !descriptionParts.some(existing => existing.includes(safe) || safe.includes(existing))) {
      descriptionParts.push(safe);
    }
  }
  const description = descriptionParts.join('\n\n').slice(0, 20_000);
  if (!description || description.length < 30) return null;

  const details = { ...schema, description };
  for (const field of ['summary', 'responsibilities', 'requirements', 'benefits']) {
    const value = sections[field] || details[field];
    if (value) details[field] = stripManpowerContacts(value);
  }
  if (!details.summary && listing.summary) details.summary = stripManpowerContacts(listing.summary);
  return details;
}

async function htmlGet(url, fetchImpl, timeoutMs) {
  const reply = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs),
    headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (personal job listing index)' } });
  if (!reply.ok) throw Error('Manpower HTTP ' + reply.status);
  if (!String(reply.headers.get('content-type')).includes('html')) throw Error('Manpower: odgovor ni HTML');
  const raw = await reply.text();
  if (Buffer.byteLength(raw) > 2_000_000) throw Error('Manpower: predolg odgovor');
  return raw;
}

function manpowerDateKey(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const timestamp = Date.parse(text);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString().slice(0, 10) : text;
}

function sameManpowerDate(left, right) {
  return manpowerDateKey(left) === manpowerDateKey(right);
}

export async function getManpower({ fetchImpl = fetch, previous = [], maxPages = 12,
  maxDetails = 20, timeoutMs = 15_000, now = Date.now(), onProgress = null } = {}) {
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 20 ||
      !Number.isInteger(maxDetails) || maxDetails < 0 || maxDetails > 80 ||
      !Array.isArray(previous) || (onProgress !== null && typeof onProgress !== 'function')) {
    throw Error('Manpower: neveljaven načrt zajema');
  }
  const jobs = [], seen = new Set();
  let finished = false;
  for (let page = 0; page < maxPages; page++) {
    const html = await htmlGet(LIST + '?page=' + page, fetchImpl, timeoutMs);
    const entries = parseManpowerListings(html);
    if (!entries.length) {
      if (!page) throw Error('Manpower: seznam je prazen');
      finished = true;
      break;
    }
    for (const item of entries) {
      if (seen.has(item.id)) throw Error('Manpower: ponovljeni ID v straničenju');
      seen.add(item.id);
      jobs.push(item);
    }
    if (!/rel="next"/.test(html)) { finished = true; break; }
  }
  if (!finished || !jobs.length) throw Error('Manpower: straničenje ni končano ali je prazno');
  const oldById = new Map(previous.filter(job => job.source === MANPOWER_SOURCE).map(job => [job.id, job]));
  const pending = [];
  const merged = jobs.map(job => {
    const old = oldById.get(job.id);
    const age = now - Date.parse(old?.detailsFetchedAt || '');
    if (old?.url === job.url && sameManpowerDate(old?.date, job.date) && old.description &&
        Number.isFinite(age) && age >= 0 && age < 14 * 86_400_000) {
      return { ...job, description: old.description, summary: old.summary || job.summary,
        ...(old.requirements ? { requirements: old.requirements } : {}),
        ...(old.benefits ? { benefits: old.benefits } : {}), detailsFetchedAt: old.detailsFetchedAt };
    }
    pending.push(job.id);
    return job;
  });
  const requested = pending.slice(0, maxDetails), byId = new Map(merged.map(job => [job.id, job]));
  let position = 0, attempted = 0, enriched = 0, failed = 0, accessLimited = false;
  const failuresByKind = {};
  function failureKind(error) {
    const message = String(error?.message || error);
    const status = Number(message.match(/Manpower HTTP (\d{3})/)?.[1] || 0);
    if (status === 403) return 'access-denied';
    if (status === 429) return 'rate-limited';
    if (status >= 500) return 'temporary-http';
    if (/timeout|timed out|TimeoutError/i.test(message)) return 'timeout';
    if (/odgovor ni HTML|content-type/i.test(message)) return 'unexpected-response';
    if (/opis ali naslov se ne ujemata/i.test(message)) return 'parser-mismatch';
    return 'other';
  }
  async function worker() {
    while (position < requested.length && failed < 8 && !accessLimited) {
      const id = requested[position++], job = byId.get(id);
      attempted++;
      try {
        const details = parseManpowerDetails(await htmlGet(job.url, fetchImpl, timeoutMs), job);
        if (!details) throw Error('Manpower: opis ali naslov se ne ujemata');
        Object.assign(job, details, { detailsFetchedAt: new Date(now).toISOString() });
        enriched++;
      } catch (error) {
        failed++;
        const kind = failureKind(error);
        failuresByKind[kind] = (failuresByKind[kind] || 0) + 1;
        if (kind === 'access-denied' || kind === 'rate-limited') accessLimited = true;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, requested.length) }, worker));
  const progress = {
    attempted, updated: enriched, cached: jobs.length - pending.length,
    failed, deferred: pending.length - attempted,
    remaining: pending.length - enriched, accessLimited, failuresByKind,
  };
  try { onProgress?.(progress); } catch {}
  console.log(`Manpower HTTP: ${jobs.length} oglasov, ${attempted} zahtev za podrobnosti, ` +
    `${enriched} dopolnjenih, ${progress.cached} iz predpomnilnika, ${failed} napak.`);
  return merged;
}
