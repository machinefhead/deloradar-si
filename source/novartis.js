// Novartis: uradni slovenski HTML seznam in posamezne javne objave.
// Brez prijave, API ključev, preusmeritev ali avtomatizacije brskalnika.
import { readableJobText, jobPostingDetails } from './job-details.js';

export const NOVARTIS_SOURCE = 'Novartis Slovenija';
export const NOVARTIS_URL = 'https://www.novartis.com/si-sl/kariera/iskanje-kariere';
const LIST_QUERY = '?country%5B0%5D=LOC_SI&field_job_posted_date=All&op=Submit&order=Datum+objave+&page=';
const LIST_SUFFIX = '&search_api_fulltext=&sort=';
const JOB_PATH = /^\/si-sl\/careers\/career-search\/job\/details\/req-(\d{6,12})-[a-z0-9-]+\/?$/i;

export function novartisPageUrl(page, sort = 'desc') {
  if (!Number.isInteger(page) || page < 0 || page > 20 ||
      !['asc', 'desc'].includes(sort)) throw Error('Novartis: neveljavna stran ali vrstni red');
  return NOVARTIS_URL + LIST_QUERY + page + LIST_SUFFIX + sort;
}

function safeJobLink(input) {
  try {
    const url = new URL(String(input || '').replace(/&amp;/gi, '&'), NOVARTIS_URL);
    const match = url.pathname.match(JOB_PATH);
    return url.origin === 'https://www.novartis.com' && !url.search && !url.hash && match
      ? { ref: match[1], url: url.href } : null;
  } catch { return null; }
}

function clean(s) {
  return readableJobText(s).replace(/\s+/g, ' ').trim();
}

function col(row, suffix) {
  return row.match(new RegExp('<td\\b[^>]*class=["\\x27][^"\\x27]*\\bviews-field-field-job-' +
    suffix + '\\b[^"\\x27]*["\\x27][^>]*>([\\s\\S]*?)<\\/td>', 'i'))?.[1] || '';
}

export function parseNovartisListing(html) {
  if (typeof html !== 'string' || !/<table\b[\s\S]*?<tbody\b/i.test(html)) {
    throw Error('Novartis: uradni javni seznam ni prepoznan');
  }
  const totalText = html.match(/Showing\s+([\d,.]+)\s+results?/i)?.[1];
  const total = totalText ? Number(totalText.replace(/[, .]/g, '')) : null;
  if (total !== null && (!Number.isInteger(total) || total < 1 || total > 500)) {
    throw Error('Novartis: sumljivo število objav');
  }
  const tbody = html.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] || '';
  const items = [];
  for (const match of tbody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const row = match[1];
    const titleCell = col(row, 'title');
    const anchor = titleCell.match(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    const official = safeJobLink(anchor?.[1]);
    if (!official) continue;
    const title = clean(anchor[2]).slice(0, 350);
    const country = clean(col(row, 'country'));
    if (!title || !/\bslovenij[ae]\b|\bslovenia\b/i.test(country)) continue;
    // Uradni Novartis HTML uporablja stolpec job-work-location.
    const site = clean(col(row, 'work-location') || col(row, 'site')).slice(0, 180);
    const location = site || 'Slovenija (kraj ni naveden)';
    const jobCategory = clean(col(row, 'business-unit')).slice(0, 180);
    const employmentType = clean(titleCell.replace(anchor[0], '')).slice(0, 180);
    items.push({ id: 'novartis:' + official.ref, reference: 'REQ-' + official.ref,
      source: NOVARTIS_SOURCE, title, company: 'Novartis', location,
      locationConfidence: site ? 'city-confirmed' : 'country-only',
      jobCategory, employmentType, url: official.url });
  }
  return { total, items: [...new Map(items.map(item => [item.id, item])).values()] };
}

function jsonJobs(html) {
  const found = [];
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let root;
    try { root = JSON.parse(m[1]); } catch { continue; }
    const nodes = Array.isArray(root) ? root : [root];
    for (const node of nodes) {
      const graph = Array.isArray(node?.['@graph']) ? node['@graph'] : [node];
      for (const item of graph) {
        const types = Array.isArray(item?.['@type']) ? item['@type'] : [item?.['@type']];
        if (types.some(t => String(t || '').split('/').pop() === 'JobPosting')) found.push(item);
      }
    }
  }
  return found;
}

function htmlDescription(html) {
  const parts = [];
  for (const suffix of ['summary', '']) {
    const key = 'field_job_description' + (suffix ? '_' + suffix : '');
    const pattern = new RegExp('<h3\\b[^>]*class=["\\x27][^"\\x27]*\\b' + key +
      '\\b[^"\\x27]*["\\x27][^>]*>[\\s\\S]*?<\\/h3>\\s*<div\\b[^>]*>([\\s\\S]*?)<\\/div>', 'i');
    const text = readableJobText(html.match(pattern)?.[1] || '');
    if (text) parts.push(text);
  }
  return parts.join('\n\n');
}

export function parseNovartisDetail(html, item, now = Date.now()) {
  const verified = safeJobLink(item?.url);
  if (!verified || item.id !== 'novartis:' + verified.ref ||
      typeof html !== 'string' || !html.includes('REQ-' + verified.ref)) {
    throw Error('Novartis: uradni ID oglasa ni potrjen');
  }
  const title = clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '');
  if (!title || title.length < 6) throw Error('Novartis: manjka uradni naslov oglasa');
  const job = jsonJobs(html).find(posting => {
    const ref = JSON.stringify(posting.identifier || '') + ' ' +
      JSON.stringify(posting.url || '') + ' ' + String(posting.title || '');
    return ref.includes(verified.ref);
  }) || jsonJobs(html)[0] || {};
  const details = jobPostingDetails(job);
  const description = String(details.description || htmlDescription(html)).trim().slice(0, 13000);
  if (description.length < 120) throw Error('Novartis: uradni opis je nepopoln');
  const due = Date.parse(job.validThrough || '');
  const deadline = Number.isFinite(due) ? new Date(due).toISOString().slice(0, 10) : '';
  if (Number.isFinite(due) && due < now) return null;
  const posted = Date.parse(job.datePosted || '');
  const date = Number.isFinite(posted) ? new Date(posted).toISOString() : '';
  const { description: _, ...otherDetails } = details;
  return { ...item, title, date, deadline, description,
    ...otherDetails,
    jobCategory: item.jobCategory || clean(job.industry || job.occupationalCategory),
    employmentType: item.employmentType || clean(job.employmentType || '') };
}

async function publicHtml(url, fetchImpl) {
  const result = await fetchImpl(url, {
    redirect: 'manual', signal: AbortSignal.timeout(20_000),
    headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (public job listing index)' },
  });
  if (result.status !== 200 || result.headers.get('location')) {
    throw Error('Novartis: HTTP ' + result.status + ' ali preusmeritev');
  }
  if (!(result.headers.get('content-type') || '').toLowerCase().includes('html') ||
      Number(result.headers.get('content-length') || 0) > 800000) {
    throw Error('Novartis: neveljaven ali prevelik HTML odgovor');
  }
  const html = await result.text();
  if (Buffer.byteLength(html) > 800000) throw Error('Novartis: prevelik HTML odgovor');
  return html;
}

export async function getNovartis({
  previous = [], maxDetails = 8, maxPages = 10, allowPartial = false,
  now = new Date().toISOString(), fetchText = url => publicHtml(url, fetch),
  pauseMs = 300,
} = {}) {
  if (!Array.isArray(previous) || !Number.isInteger(maxDetails) || maxDetails < 1 || maxDetails > 20 ||
      !Number.isInteger(maxPages) || maxPages < 1 || maxPages > 20 ||
      !Number.isInteger(pauseMs) || pauseMs < 0 || pauseMs > 5000 ||
      !Number.isFinite(Date.parse(now))) {
    throw Error('Novartis: neveljavne meje postopnega zajema');
  }
  const first = parseNovartisListing(await fetchText(novartisPageUrl(0, 'desc')));
  if (!first.total || !first.items.length || first.total < first.items.length) {
    throw Error('Novartis: nepopoln seznam na prvi strani');
  }
  const pageCount = Math.ceil(first.total / 10);
  if (pageCount > maxPages && !allowPartial) throw Error('Novartis: preveč strani za varni zajem');
  const seen = new Map(first.items.map(item => [item.id, item]));
  const pages = Math.min(pageCount, maxPages);
  let primaryRows = first.items.length;
  for (let page = 1; page < pages; page++) {
    if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    const result = parseNovartisListing(await fetchText(novartisPageUrl(page, 'desc')));
    primaryRows += result.items.length;
    for (const item of result.items) seen.set(item.id, item);
  }
  const primaryDuplicateRows = primaryRows - seen.size;
  // Novartisovo straničenje po datumu včasih ponovi oglase na meji strani.
  // Če primarni vrstni red ni popoln, združimo še javni nasprotni vrstni red;
  // ID in uradno podrobnost še vedno preverimo pred objavo.
  const usedSortFallback = pages === pageCount &&
    (seen.size < first.total || primaryDuplicateRows > 0);
  if (usedSortFallback) {
    for (let page = 0; page < pages; page++) {
      if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
      const result = parseNovartisListing(await fetchText(novartisPageUrl(page, 'asc')));
      for (const item of result.items) seen.set(item.id, item);
    }
  }
  if (!allowPartial && seen.size < first.total) {
    throw Error('Novartis: nepopolno straničenje; ' + seen.size + '/' + first.total +
      ' različnih uradnih ID-jev; ohrani stari posnetek');
  }
  const listedTotal = Math.max(first.total, seen.size);
  const previousMap = new Map(previous.filter(x => x.source === NOVARTIS_SOURCE)
    .map(x => [x.id, x]));
  const jobs = new Map();
  const candidates = [];
  const moment = Date.parse(now);
  for (const item of seen.values()) {
    const past = previousMap.get(item.id);
    const expiration = Date.parse(past?.deadline ? past.deadline + 'T23:59:59Z' : '');
    if (past && past.url === item.url && String(past.description || '').length >= 120 &&
        (!Number.isFinite(expiration) || expiration >= moment)) {
      jobs.set(item.id, { ...past, jobCategory: item.jobCategory || past.jobCategory,
        location: item.location, locationConfidence: item.locationConfidence });
    } else candidates.push(item);
  }
  let attempted = 0, unavailable = 0;
  for (const item of candidates.slice(0, maxDetails)) {
    if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    attempted++;
    // Fail closed on HTTP 403/429 or unexpected formats. The full-capture
    // resilience layer retains previously published jobs on any failure.
    const html = await fetchText(item.url);
    const found = parseNovartisDetail(html, item, moment);
    if (found) jobs.set(item.id, found);
    else unavailable++;
  }
  if (!jobs.size) throw Error('Novartis: noben izvirni oglas ni potrjen');
  const result = { jobs: [...jobs.values()], progress: { checked: jobs.size,
    total: listedTotal, reportedTotal: first.total, listed: seen.size, requested: attempted,
    unavailable, pending: jobs.size < listedTotal || pages < pageCount,
    pages, pagesTotal: pageCount, primaryDuplicateRows,
    sortFallbackPages: usedSortFallback ? pages : 0 } };
  console.log('Novartis: ' + result.jobs.length + ' potrjenih uradnih oglasov, ' +
    attempted + ' novih podrobnosti; ' + pages + '/' + pageCount + ' strani' +
    (usedSortFallback ? ' + ' + pages + ' rezervnih strani.' : '.'));
  return result;
}
