// Slovenske železnice: uradni javni seznam razpisov in povezani javni opisi.
// Ne odpiramo obrazcev za prijavo, ne sledimo preusmeritvam in ne ugibamo krajev.
import { readableJobText } from './job-details.js';

export const SZ_SOURCE = 'Slovenske železnice';
export const SZ_URL = 'https://www.sz.si/kariera/razpisi-za-prosta-delovna-mesta/';
const ORIGIN = 'https://www.sz.si';
const DETAIL_RE = /^\/pogoji_za_zaposlitev\/[a-z0-9-]+\/$/;
const MAX_JOBS = 40;

function clean(value) {
  return readableJobText(value || '')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(?:\+386|00386|0)\s*\d{1,3}[ \-/.]*\d{3}[ \-/.]*\d{3,4}\b/g, '')
    .trim();
}

function exactLink(href) {
  try {
    const url = new URL(String(href).replace(/&amp;/g, '&'), SZ_URL);
    return url.origin === ORIGIN && !url.search && !url.hash && DETAIL_RE.test(url.pathname) ? url.href : '';
  } catch { return ''; }
}

export function parseSzListing(html) {
  if (!/Vsa prosta delovna mesta/i.test(html)) throw Error('SŽ: uradni seznam ni prepoznan');
  const found = new Map();
  for (const match of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = exactLink(match[1]);
    if (!url) continue;
    const title = clean(match[2])
      .replace(/Rok za prijavo:\s*\d{1,2}\.\s*[a-zčšž]+\s+\d{4}/i, '')
      .replace(/\bPodrobno\b/gi, '').trim().slice(0, 300);
    if (!title || found.has(url)) throw Error('SŽ: naslov manjka ali je razpis podvojen');
    found.set(url, { url, title });
  }
  if (!found.size || found.size > MAX_JOBS) throw Error('SŽ: prazen ali prevelik seznam');
  return [...found.values()];
}

function exactDate(day, month, year) {
  const value = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const parsed = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value ? value : '';
}

export function parseSzJob(html, candidate, now = new Date().toISOString()) {
  if (exactLink(candidate?.url) !== candidate?.url || !candidate.title) {
    throw Error('SŽ: neveljavna izvirna povezava ali naslov');
  }
  const text = clean(html);
  const begin = text.search(/Rok za oddajo vloge\s*:/i);
  const ending = begin >= 0 ? text.indexOf('Vsa prosta delovna mesta', begin) : -1;
  if (begin < 0 || ending <= begin) throw Error('SŽ: javni razpis ni prepoznan');
  const body = text.slice(begin, ending).trim();
  const number = body.match(/Številka\s*:\s*(\d{1,5})\s*\/\s*(\d{2})\b/i);
  const due = body.match(/Rok za oddajo vloge\s*:\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\b/i);
  const deadline = due ? exactDate(due[1], due[2], due[3]) : '';
  const workPlace = body.match(/Mesto nastopa dela\s*:\s*([^\n]+)/i);
  const location = clean(workPlace?.[1]).replace(/\.$/, '').slice(0, 180);
  const descriptionAt = body.search(/Opis dela\s*:/i);
  const description = descriptionAt >= 0 ? body.slice(descriptionAt).slice(0, 8000) : '';
  if (!number || !deadline || !location || description.length < 100) {
    throw Error('SŽ: številka, rok, kraj ali celoten opis manjka');
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana',
    year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  if (deadline < today) return null;
  return { id: `sz:${number[1]}-${number[2]}`, source: SZ_SOURCE,
    company: /SŽ-Infrastruktura/i.test(body) ? 'SŽ-Infrastruktura, d.o.o.' : SZ_SOURCE,
    title: candidate.title, location, description, date: '', deadline, url: candidate.url };
}

async function publicHtml(url, fetchImpl) {
  const response = await fetchImpl(url, { redirect: 'manual',
    headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (personal job listing index)' },
    signal: AbortSignal.timeout(20_000) });
  if (response.status !== 200 || response.headers.get('location')) {
    throw Error(`SŽ: javni vir HTTP ${response.status}`);
  }
  if (Number(response.headers.get('content-length') || 0) > 550_000) throw Error('SŽ: prevelik HTTP odgovor');
  const html = await response.text();
  if (html.length > 550_000) throw Error('SŽ: prevelik HTML odgovor');
  return html;
}

export async function getSlovenskeZeleznice({ fetchImpl = fetch, now = new Date().toISOString(), pauseMs = 600 } = {}) {
  if (!Number.isFinite(Date.parse(now)) || !Number.isInteger(pauseMs) || pauseMs < 0) {
    throw Error('SŽ: neveljavni parametri');
  }
  const listed = parseSzListing(await publicHtml(SZ_URL, fetchImpl));
  const jobs = [];
  const ids = new Set();
  for (const item of listed) {
    if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    const job = parseSzJob(await publicHtml(item.url, fetchImpl), item, now);
    if (!job) continue;
    if (ids.has(job.id)) throw Error('SŽ: dve povezavi z isto številko razpisa');
    ids.add(job.id);
    jobs.push(job);
  }
  if (!jobs.length) throw Error('SŽ: ni potrjenih aktivnih razpisov');
  console.log(`Slovenske železnice: ${jobs.length} razpisov iz 1 seznama in ${listed.length} podrobnosti.`);
  return { jobs, progress: { checked: listed.length, total: listed.length, pending: false } };
}
