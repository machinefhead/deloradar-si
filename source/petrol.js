// Petrol: samo uradni javni seznam in javne strani razpisov.
// Zavrnitev dostopa, preusmeritev ali nepopoln seznam ustavijo ciljno objavo.
import { readableJobText, jobPostingDetails } from './job-details.js';

export const PETROL_SOURCE = 'Petrol';
export const PETROL_URL = 'https://www.petrol.eu/sl/kariera/prosta-delovna-mesta';
const ORIGIN = 'https://www.petrol.eu';
const DETAIL_RE = /^\/sl\/prosto-delovno-mesto\/(a0N[A-Za-z0-9]{8,18})\.html$/;
const MAX_JOBS = 60;

function clean(value) {
  return readableJobText(value || '')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(?:\+386|00386|0)\s*\d{1,3}[ \-/.]*\d{3}[ \-/.]*\d{3,4}\b/g, '')
    .trim();
}

function exactUrl(href) {
  try {
    const url = new URL(String(href).replace(/&amp;/g, '&'), PETROL_URL);
    const match = url.pathname.match(DETAIL_RE);
    if (url.origin === ORIGIN && !url.search && !url.hash && match) {
      return { id: match[1], url: url.href };
    }
  } catch { /* Neveljavno povezavo preprosto izločimo. */ }
  return null;
}

export function parsePetrolListing(html) {
  if (!/<h1\b[^>]*>[\s\S]*?Prosta delovna mesta[\s\S]*?<\/h1>/i.test(html)) {
    throw Error('Petrol: javni seznam ni prepoznan');
  }
  const found = new Map();
  for (const match of html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)) {
    const link = exactUrl(match[1]);
    if (!link) continue;
    if (found.has(link.id) && found.get(link.id) !== link.url) throw Error('Petrol: neskladni izvirni URL-ji');
    found.set(link.id, link.url);
  }
  if (!found.size || found.size > MAX_JOBS) throw Error('Petrol: prazen ali prevelik seznam razpisov');
  return [...found.entries()].map(([id, url]) => ({ id, url }));
}

function postingsIn(html) {
  const result = [];
  for (const script of html.matchAll(/<script\b(?=[^>]*\btype\s*=\s*["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try { data = JSON.parse(script[1].trim()); } catch { throw Error('Petrol: neveljavni uradni strukturirani podatki'); }
    const queue = [data];
    while (queue.length) {
      const item = queue.pop();
      if (Array.isArray(item)) { queue.push(...item); continue; }
      if (!item || typeof item !== 'object') continue;
      const types = Array.isArray(item['@type']) ? item['@type'] : [item['@type']];
      if (types.includes('JobPosting')) result.push(item);
      if (Array.isArray(item['@graph'])) queue.push(...item['@graph']);
    }
  }
  return result;
}

function isoDate(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  return new Date(value).toISOString().slice(0, 10);
}

function dateInText(text) {
  const found = text.match(/(?:najkasneje\s+)?do\s+(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\b/i);
  if (!found) return '';
  return isoDate(`${found[3]}-${found[2].padStart(2, '0')}-${found[1].padStart(2, '0')}T00:00:00Z`);
}

function locationOf(posting) {
  const entries = Array.isArray(posting.jobLocation) ? posting.jobLocation : [posting.jobLocation];
  return entries.map(item => {
    const address = item?.address || item;
    if (typeof address === 'string') return clean(address);
    return clean([address?.streetAddress, address?.postalCode, address?.addressLocality]
      .filter(Boolean).join(', ') || item?.name || '');
  }).filter(Boolean).join(' / ').slice(0, 180);
}

function fromVisibleHtml(html, candidate, now) {
  // Nekatere uradne strani imajo poln javni opis, ne pa JobPosting JSON-LD.
  // Uporabimo samo jasne naslove sklopov iz iste javne HTML strani.
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const title = clean(heading).slice(0, 300);
  const text = clean(html);
  const start = text.search(/Na kratko o delovnem mestu/i);
  const end = start >= 0 ? text.indexOf('Oddajte prijavo', start) : -1;
  if (!title || start < 0 || end < 0 || end <= start) {
    throw Error('Petrol: javni razpis nima prepoznanega naslova ali vsebine');
  }
  const description = text.slice(start, end).trim().slice(0, 8000);
  const place = description.match(/Kraj opravljanja dela\s*\n([\s\S]*?)(?=\n\s*(?:Naloge, ki vas pričakujejo|Naloge in odgovornosti|Naloge in zadolžitve)\b)/i)?.[1];
  const location = clean(place).slice(0, 180);
  if (!location || description.length < 100) throw Error('Petrol: kraj ali celoten opis manjka');
  const deadline = dateInText(description);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana',
    year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  if (deadline && deadline < today) return null;
  return { id: `petrol:${candidate.id}`, source: PETROL_SOURCE,
    company: /^GEOPLIN\b/i.test(title) ? 'Geoplin d.o.o.' : PETROL_SOURCE,
    title, location, description, date: '', deadline, url: candidate.url };
}

export function parsePetrolJob(html, candidate, now = new Date().toISOString()) {
  const verified = exactUrl(candidate?.url);
  if (!verified || verified.id !== candidate.id) throw Error('Petrol: nepravilna povezava oglasa');
  const postings = postingsIn(html);
  if (!postings.length) return fromVisibleHtml(html, candidate, now);
  if (postings.length !== 1) throw Error('Petrol: več neujemajočih se JobPosting zapisov');
  const posting = postings[0];
  if (posting.url && new URL(posting.url, ORIGIN).href !== candidate.url) {
    throw Error('Petrol: strukturirani oglas kaže drugam');
  }
  const title = clean(posting.title).slice(0, 300);
  const description = clean(posting.description).slice(0, 8000);
  const location = locationOf(posting);
  const employer = clean(posting.hiringOrganization?.name || 'Petrol');
  const date = isoDate(posting.datePosted);
  const deadline = dateInText(description) || isoDate(posting.validThrough);
  if (!title || description.length < 100 || !location || !employer) {
    throw Error('Petrol: naslov, kraj ali celotni opis ni prepoznan');
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana',
    year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  if (deadline && deadline < today) return null;
  return { ...jobPostingDetails(posting), id: `petrol:${candidate.id}`,
    source: PETROL_SOURCE, company: employer, title, location, description, date, deadline,
    url: candidate.url };
}

async function publicHtml(url, fetchImpl) {
  const response = await fetchImpl(url, { redirect: 'manual',
    headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (personal job listing index)' },
    signal: AbortSignal.timeout(20_000) });
  if (response.status !== 200 || response.headers.get('location')) {
    throw Error(`Petrol: javni vir HTTP ${response.status}`);
  }
  if (Number(response.headers.get('content-length') || 0) > 600_000) throw Error('Petrol: prevelik HTTP odgovor');
  const html = await response.text();
  if (html.length > 600_000) throw Error('Petrol: prevelik HTML odgovor');
  return html;
}

export async function getPetrol({ fetchImpl = fetch, now = new Date().toISOString(), pauseMs = 600 } = {}) {
  if (!Number.isFinite(Date.parse(now)) || !Number.isInteger(pauseMs) || pauseMs < 0) {
    throw Error('Petrol: neveljavni parametri zajema');
  }
  const listed = parsePetrolListing(await publicHtml(PETROL_URL, fetchImpl));
  const jobs = [];
  for (const item of listed) {
    if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    const job = parsePetrolJob(await publicHtml(item.url, fetchImpl), item, now);
    if (job) jobs.push(job);
  }
  if (!jobs.length) throw Error('Petrol: brez potrjenih aktivnih oglasov');
  console.log(`Petrol: ${jobs.length} aktualnih razpisov iz 1 seznama in ${listed.length} uradnih podrobnosti.`);
  return { jobs, progress: { checked: listed.length, total: listed.length, pending: false } };
}
