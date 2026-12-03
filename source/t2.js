// T-2: samo javni uradni seznam in razpisi; brez obrazcev in prijav.
import { readableJobText } from './job-details.js';

export const T2_SOURCE = 'T-2';
export const T2_URL = 'https://www.t-2.net/seznam-prostih-delovnih-mest';
const ORIGIN = 'https://www.t-2.net';
const DETAIL = /^\/prosto-delovno-mesto-[a-z0-9-]{8,100}$/;
const MAX_JOBS = 20;

function safeDetail(href) {
  try {
    const url = new URL(String(href).replace(/&amp;/gi, '&'), T2_URL);
    return url.origin === ORIGIN && !url.search && !url.hash && DETAIL.test(url.pathname)
      ? { id: url.pathname.slice(1), url: url.href } : null;
  } catch { return null; }
}

function clean(value) {
  return readableJobText(value || '')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(?:\+386|00386|0)\s*\d{1,3}[ \-/.]*\d{3}[ \-/.]*\d{3,4}\b/g, '')
    .trim();
}

export function parseT2Listing(html) {
  if (!/<h[12]\b[^>]*>[\s\S]{0,250}\bZaposlujemo\b[\s\S]{0,250}<\/h[12]>/i.test(html)) {
    throw Error('T-2: javni seznam ni prepoznan');
  }
  const found = new Map();
  for (const match of html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)) {
    const item = safeDetail(match[1]);
    if (item) found.set(item.id, item.url);
  }
  if (!found.size || found.size > MAX_JOBS) throw Error('T-2: prazen ali nepričakovano dolg seznam');
  return [...found.entries()].map(([id, url]) => ({ id, url }));
}

function deadlineFromText(text) {
  const found = text.match(/(?:prijave sprejemamo|prijavite se|prijav[eoa]?)\s*(?:najkasneje\s*)?do\s*(?:\w+,?\s*)?(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/i);
  if (!found) return '';
  const date = `${found[3]}-${found[2].padStart(2, '0')}-${found[1].padStart(2, '0')}`;
  return Number.isFinite(Date.parse(date + 'T00:00:00Z')) ? date : '';
}

function locationOf(text) {
  const line = text.match(/(?:Delo (?:bo )?potekalo|Kraj (?:opravljanja )?dela|Delo se (?:bo )?opravlja)[^.\n]{0,220}/i)?.[0] || '';
  const cities = ['Maribor', 'Ljubljana', 'Celje', 'Koper', 'Kranj', 'Ptuj', 'Novo mesto'];
  const forms = /\b(Mariboru|Ljubljani|Celju|Kopru|Kranju|Ptuju|Novem mestu)\b/i;
  const found = line.match(forms)?.[1];
  const normalized = {
    mariboru: 'Maribor', ljubljani: 'Ljubljana', celju: 'Celje', kopru: 'Koper',
    kranju: 'Kranj', ptuju: 'Ptuj', 'novem mestu': 'Novo mesto',
  };
  return normalized[found?.toLowerCase()] || cities.find(city =>
    new RegExp(`\\b${city}\\b`, 'i').test(line)) || 'Slovenija';
}

export function parseT2Job(html, candidate, now = new Date().toISOString()) {
  const verified = safeDetail(candidate?.url);
  if (!verified || verified.id !== candidate.id) throw Error('T-2: neveljavna uradna povezava');
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const title = clean(heading?.[1]).slice(0, 300);
  if (!heading || !title || title.length < 8) throw Error('T-2: manjka naslov oglasa');
  const visible = clean(html.slice(heading.index + heading[0].length));
  const end = visible.search(/(?:\n|^)\s*T-2 d\.o\.o\.(?:\s|$)/i);
  if (end < 0) throw Error('T-2: meje izvirnega oglasa niso prepoznane');
  const description = visible.slice(0, end).trim().slice(0, 8000);
  if (description.length < 150 || !/(?:PODROČJE DELA|TVOJE NALOGE|KAJ PRIČAKUJEMO|KAJ POTREBUJEŠ|IŠČEMO)/i.test(description)) {
    throw Error('T-2: celoten opis ali naloge manjkajo');
  }
  const deadline = deadlineFromText(description);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana',
    year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  if (deadline && deadline < today) return null;
  return { id: `t2:${candidate.id}`, source: T2_SOURCE, company: 'T-2 d.o.o.', title,
    description, location: locationOf(description), date: '', deadline, url: candidate.url };
}

async function publicHtml(url, fetchImpl) {
  const response = await fetchImpl(url, { redirect: 'manual',
    headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (personal job listing index)' },
    signal: AbortSignal.timeout(20_000) });
  if (response.status !== 200 || response.headers.get('location')) {
    throw Error(`T-2: uradni vir HTTP ${response.status}`);
  }
  if (!(response.headers.get('content-type') || '').toLowerCase().includes('text/html')) {
    throw Error('T-2: odgovor ni uradni HTML seznam');
  }
  if (Number(response.headers.get('content-length') || 0) > 450_000) throw Error('T-2: prevelik odgovor');
  const html = await response.text();
  if (Buffer.byteLength(html) > 450_000) throw Error('T-2: prevelik HTML odgovor');
  return html;
}

export async function getT2({ fetchImpl = fetch, now = new Date().toISOString(), pauseMs = 500 } = {}) {
  if (!Number.isFinite(Date.parse(now)) || !Number.isInteger(pauseMs) || pauseMs < 0 || pauseMs > 5000) {
    throw Error('T-2: neveljavni parametri');
  }
  const listed = parseT2Listing(await publicHtml(T2_URL, fetchImpl));
  const jobs = [];
  for (const item of listed) {
    if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    const job = parseT2Job(await publicHtml(item.url, fetchImpl), item, now);
    if (job) jobs.push(job);
  }
  if (!jobs.length) throw Error('T-2: brez potrjenih aktivnih oglasov');
  console.log(`T-2: ${jobs.length} razpisov iz 1 seznama in ${listed.length} javnih podrobnosti.`);
  return { jobs, progress: { checked: listed.length, total: listed.length, pending: false } };
}
