// Dodatni javni seznami delodajalcev in portalov.
// Razpoložljive podatke JobPosting dopolnimo brez dodatnih obiskov strani.
import { jobPostingDetails, readableJobText } from './job-details.js';
import { enrichJobsProgressively, contentOfClassDiv } from './job-enrichment.js';

const DM_LIST = 'https://www.dm-jobs.si/job-listing/';
const NOVA_SITEMAP = 'https://novapriloznost.si/job_listing-sitemap.xml';

function tidy(value) {
  return typeof value === 'string'
    ? value.replace(/\s+/g, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').trim()
    : '';
}

async function getPublicText(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(16_000),
    headers: {
      accept: 'text/html,application/xml;q=0.9',
      'user-agent': 'DeloRadar/0.1 (non-commercial job metadata index)',
    },
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  if (Number(response.headers.get('content-length')) > 2_000_000) throw Error('Prevelik odgovor vira');
  const content = await response.text();
  if (content.length > 2_000_000) throw Error('Prevelik odgovor vira');
  return content;
}

export function parseDmPage(html, now = Date.now()) {
  const raw = html.match(/<script\b[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!raw) throw Error('dm: javni seznam nima podatkov');
  const nodes = JSON.parse(raw);
  if (!Array.isArray(nodes) || nodes.length > 30_000) throw Error('dm: nepričakovana oblika seznama');
  const summary = nodes.find(item => item && !Array.isArray(item) && typeof item === 'object' &&
    Number.isInteger(item.count) && Number.isInteger(item.jobs) && Array.isArray(nodes[item.jobs]));
  if (!summary) throw Error('dm: število oglasov ni razvidno');
  const count = nodes[summary.count], references = nodes[summary.jobs];
  // Javni HTML ima največ 10 zapisov na stran. Dokler ni preverjeno
  // straničenje, ne prikazujemo nepopolnega nabora kot celotnega.
  if (!Number.isInteger(count) || count < 0 || count > 500 || references.length > count || references.length > 10 || (count > 0 && !references.length)) {
    throw Error('dm: nepopoln seznam; potrebno je straničenje');
  }
  const jobs = new Map(), ids = new Set();
  for (const reference of references) {
    const item = nodes[reference];
    if (!item || typeof item !== 'object') throw Error('dm: neveljaven zapis oglasa');
    const id = tidy(nodes[item.jobId]), title = tidy(nodes[item.title]);
    const url = tidy(nodes[item.jobInviteUrl]);
    if (!/^\d{3,10}$/.test(id) || !title ||
        !new RegExp('^https://www\\.dm-jobs\\.si/job/[^/]+/' + id + '/?$').test(url)) {
      throw Error('dm: neveljaven javni URL ali ID');
    }
    if (ids.has(id)) throw Error('dm: podvojen ID na strani');
    ids.add(id);
    // Samoiniciativne prijave niso razpisana prosta delovna mesta.
    if (/samoiniciativna prijava/i.test(title)) continue;
    const due = Date.parse(tidy(nodes[item.postEndDate]));
    if (Number.isFinite(due) && due < now) continue;
    const address = tidy(nodes[item.altAddress]);
    const addressRefs = nodes[item.addresses];
    const firstAddress = Array.isArray(addressRefs) ? nodes[addressRefs[0]] : null;
    const actualCity = firstAddress && tidy(nodes[firstAddress.city] || nodes[firstAddress.altCity]);
    // Poštni kraj se lahko razlikuje od dejanskega kraja dela.
    const town = actualCity || address.match(/\b\d{4}\s+(.+)$/)?.[1] || address;
    const hours = tidy(nodes[item.workHours]), type = tidy(nodes[item.jobType]);
    const category = tidy(nodes[item.category]), workplace = tidy(nodes[item.workPlaceType]);
    jobs.set(id, { id: 'dm:' + id, source: 'dm Slovenija', title, company: 'dm Slovenija',
      location: town, date: '', deadline: Number.isFinite(due) ? new Date(due).toISOString() : '', url,
      ...(hours ? {workHours: hours} : {}),
      ...(type ? {employmentType: type} : {}),
      ...(category ? {jobCategory: category} : {}),
      ...(workplace ? {workplaceType: workplace} : {}) });
  }
  return { count, ids: [...ids], jobs: [...jobs.values()] };
}



function safeDmText(value, maxLength=20000) {
  return readableJobText(value).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'')
    .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g,'').trim().slice(0,maxLength);
}
function sameDmTitle(a,b) {
  const clean=value=>safeDmText(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/gi,' ').trim().toLowerCase();
  return clean(a)===clean(b);
}
export function parseDmDetails(html, job, now=Date.now()) {
  const id=String(job?.id||'').replace(/^dm:/,'');
  if(job?.source!=='dm Slovenija'||!/^\d{3,10}$/.test(id)||
      !new RegExp('^https://www\\.dm-jobs\\.si/job/[^/]+/'+id+'/?
  const page = parseDmPage(html, now);
  if (page.ids.length !== page.count) throw Error('dm: nepopoln seznam; potrebno je straničenje');
  return page.jobs;
}

export async function getDm({ fetchText = getPublicText, now = Date.now(), pauseMs = 300, previous = [], maxDetails = 0 } = {}) {
  const first = parseDmPage(await fetchText(DM_LIST), now);
  const ids = new Set(first.ids), jobs = new Map(first.jobs.map(j => [j.id, j]));
  const pages = Math.ceil(first.count / 10);
  if (pages > 10 || first.ids.length !== Math.min(first.count, 10)) throw Error('dm: nepopoln prvi seznam');
  for (let page = 2; page <= pages; page++) {
    if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    const url = new URL(DM_LIST);
    url.searchParams.set('page', String(page));
    url.searchParams.set('perPage', '10');
    const next = parseDmPage(await fetchText(url.href), now);
    if (next.count !== first.count || next.ids.length !== Math.min(10, first.count - (page - 1) * 10)) throw Error('dm: nepopolna naslednja stran');
    for (const id of next.ids) {
      if (ids.has(id)) throw Error('dm: podvojen ID med stranmi');
      ids.add(id);
    }
    for (const job of next.jobs) jobs.set(job.id, job);
  }
  if (ids.size !== first.count) throw Error('dm: nepopolno straničenje');
  const current=[...jobs.values()];
  if (!maxDetails) return current;
  const enriched=await enrichJobsProgressively(current, previous, {
    name: 'dm Slovenija', limit: maxDetails, concurrency: 1, now,
    getDetails: job => fetchText(job.url), parseDetails: parseDmDetails,
  });
  const previously=new Map(previous.filter(j=>j.source==='dm Slovenija').map(j=>[j.id,j]));
  for(const job of enriched) {
    const older=previously.get(job.id);
    // Datum preverjene objave ni na vseh DM seznamih, zato ga lahko ponovno
    // uporabimo samo pri nespremenjenem ID-ju, URL-ju in naslovu.
    if(!job.date && older?.date && older.detailsFetchedAt &&
        older.url===job.url && older.title===job.title)
      job.date=older.date;
  }
  return enriched;
}

export function parseNovaPriloznostSitemap(xml) {
  if (!/<urlset\b/i.test(xml)) throw Error('Nova Priložnost: sitemap manjka');
  const links = new Map();
  for (const block of xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const value = block[1].match(/<loc>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/loc>/i)?.[1]?.trim();
    if (!value) continue;
    let url;
    try { url = new URL(value); } catch { continue; }
    const match = url.pathname.match(/^\/delovno-mesto\/([a-z0-9-]+)\/?$/i);
    if (url.origin !== 'https://novapriloznost.si' || !match) continue;
    url.search = ''; url.hash = '';
    links.set(url.href, { id: 'novapriloznost:' + match[1], url: url.href });
  }
  if (links.size > 300) throw Error('Nova Priložnost: nepričakovano velik seznam');
  return [...links.values()];
}

export function parseNovaPriloznostJob(html, listing, now = Date.now()) {
  let data;
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1]);
      const nodes = Array.isArray(parsed) ? parsed : parsed['@graph'] || [parsed];
      data = nodes.find(item => item && (item['@type'] === 'JobPosting' || item['@type']?.includes?.('JobPosting')));
      if (data) break;
    } catch { /* Neveljavna pomožna shema ni JobPosting. */ }
  }
  if (!data) throw Error('Nova Priložnost: oglas nima strukturiranih podatkov');
  const title = tidy(data.title);
  const until = Date.parse(data.validThrough || '');
  if (!title || !Number.isFinite(until)) throw Error('Nova Priložnost: manjka naslov ali rok');
  if (until < now) return null;
  const places = Array.isArray(data.jobLocation) ? data.jobLocation : [data.jobLocation];
  const address = places[0]?.address;
  const country = typeof address === 'object' ? address?.addressCountry?.name || address?.addressCountry : '';
  if (country && !/^(SI|Slovenia|Slovenija)$/i.test(country)) return null;
  const location = typeof address === 'string' ? address : address?.addressLocality || '';
  // Pri nekaterih oglasih država ni zapisana, čeprav je kraj nedvoumno v tujini.
  // Izločimo samo jasno potrjene tuje kraje; drugih neznanih krajev ne ugibamo.
  if (/\b(?:Stuttgart|München|Munich|Graz|Wien|Vienna|Zagreb|Klagenfurt|Villach|Berlin)\b/i.test(location)) return null;
  const posted = Date.parse(data.datePosted || '');
  return {
    id: listing.id, source: 'Nova Priložnost', title,
    company: tidy(data.hiringOrganization?.name || ''),
    location: tidy(location),
    date: Number.isFinite(posted) ? new Date(posted).toISOString() : '',
    deadline: new Date(until).toISOString(), url: listing.url,
    ...jobPostingDetails(data),
  };
}

export async function getNovaPriloznost() {
  const listings = parseNovaPriloznostSitemap(await getPublicText(NOVA_SITEMAP));
  if (!listings.length) throw Error('Nova Priložnost: ni veljavnih URL-jev v sitemapu');
  const jobs = [];
  for (let i = 0; i < listings.length; i += 3) {
    const batch = await Promise.all(listings.slice(i, i + 3).map(async listing =>
      parseNovaPriloznostJob(await getPublicText(listing.url), listing)));
    jobs.push(...batch.filter(Boolean));
    if (i + 3 < listings.length) await new Promise(resolve => setTimeout(resolve, 200));
  }
  return [...new Map(jobs.map(job => [job.id, job])).values()];
}
).test(job.url||''))return null;
  const h1=String(html).match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if(!h1 || !sameDmTitle(h1,job.title))return null;
  const script=html.match(/<script\b[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  let nodes=[];
  try{nodes=JSON.parse(script||'[]')}catch{}
  if(!Array.isArray(nodes)||nodes.length>30000)return null;
  const info=nodes.find(item=>item&&typeof item==='object'&&!Array.isArray(item)&&
    Number.isInteger(item.jobId)&&Number.isInteger(item.jobInviteUrl)&&
    nodes[item.jobId]===id&&String(nodes[item.jobInviteUrl]||'').replace(/\/$/,'')===job.url.replace(/\/$/,''));
  if(!info)return null;
  const postings=[];
  for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
    try{
      const data=JSON.parse(m[1]);
      const items=Array.isArray(data)?data:Array.isArray(data?.['@graph'])?data['@graph']:[data];
      postings.push(...items.filter(x=>x&&
        (x['@type']==='JobPosting'||Array.isArray(x['@type'])&&x['@type'].includes('JobPosting'))));
    }catch{}
  }
  const posting=postings.find(x=>sameDmTitle(x.title,job.title));
  if(!posting)return null;
  const identifier=typeof posting.identifier==='object'?posting.identifier?.value:posting.identifier;
  if(/^\d{3,10}$/.test(String(identifier||''))&&String(identifier)!==id)return null;
  const due=Date.parse(posting.validThrough||'');
  if(Number.isFinite(due)&&due<now)return null;
  const details=jobPostingDetails(posting);
  const ownDescription=safeDmText(details.description||nodes[info.description]||'');
  // Omeji podrazdelke na en vsebinski blok delovnega mesta:
  // razredi "profile" ali "benefits" se lahko pojavijo tudi v navigaciji.
  const contentRoot=contentOfClassDiv(html,'job-detail-description');
  const sections={
    responsibilities:contentRoot?safeDmText(contentOfClassDiv(contentRoot,'tasks')):'',
    requirements:contentRoot?safeDmText(contentOfClassDiv(contentRoot,'profile')):'',
    benefits:contentRoot?safeDmText(contentOfClassDiv(contentRoot,'benefits')):'',
  };
  if(ownDescription.length<60 && !Object.values(sections).some(x=>x.length>=60))return null;
  details.description=ownDescription||Object.values(sections).filter(Boolean).join('\n\n').slice(0,20000);
  for(const [key,value] of Object.entries(sections))if(value)details[key]=value;
  for(const key of ['description','requirements','responsibilities','benefits','skills','employmentType','workHours']){
    if(typeof details[key]==='string')details[key]=safeDmText(details[key]);
  }
  const hours=typeof nodes[info.workHours]==='string'?safeDmText(nodes[info.workHours],200):'';
  if(hours && !details.workHours)details.workHours=hours;
  const type=typeof nodes[info.jobType]==='string'?safeDmText(nodes[info.jobType],200):'';
  if(type && !details.employmentType)details.employmentType=type;
  const published=Date.parse(posting.datePosted||nodes[info.datePosted]||'');
  if(Number.isFinite(published))details.date=new Date(published).toISOString();
  return details;
}

export function parseDmListings(html, now = Date.now()) {
  const page = parseDmPage(html, now);
  if (page.ids.length !== page.count) throw Error('dm: nepopoln seznam; potrebno je straničenje');
  return page.jobs;
}

export async function getDm({ fetchText = getPublicText, now = Date.now(), pauseMs = 300, previous = [], maxDetails = 0 } = {}) {
  const first = parseDmPage(await fetchText(DM_LIST), now);
  const ids = new Set(first.ids), jobs = new Map(first.jobs.map(j => [j.id, j]));
  const pages = Math.ceil(first.count / 10);
  if (pages > 10 || first.ids.length !== Math.min(first.count, 10)) throw Error('dm: nepopoln prvi seznam');
  for (let page = 2; page <= pages; page++) {
    if (pauseMs) await new Promise(resolve => setTimeout(resolve, pauseMs));
    const url = new URL(DM_LIST);
    url.searchParams.set('page', String(page));
    url.searchParams.set('perPage', '10');
    const next = parseDmPage(await fetchText(url.href), now);
    if (next.count !== first.count || next.ids.length !== Math.min(10, first.count - (page - 1) * 10)) throw Error('dm: nepopolna naslednja stran');
    for (const id of next.ids) {
      if (ids.has(id)) throw Error('dm: podvojen ID med stranmi');
      ids.add(id);
    }
    for (const job of next.jobs) jobs.set(job.id, job);
  }
  if (ids.size !== first.count) throw Error('dm: nepopolno straničenje');
  const current=[...jobs.values()];
  if (!maxDetails) return current;
  const enriched=await enrichJobsProgressively(current, previous, {
    name: 'dm Slovenija', limit: maxDetails, concurrency: 1, now,
    getDetails: job => fetchText(job.url), parseDetails: parseDmDetails,
  });
  const previously=new Map(previous.filter(j=>j.source==='dm Slovenija').map(j=>[j.id,j]));
  for(const job of enriched) {
    const older=previously.get(job.id);
    // Datum preverjene objave ni na vseh DM seznamih, zato ga lahko ponovno
    // uporabimo samo pri nespremenjenem ID-ju, URL-ju in naslovu.
    if(!job.date && older?.date && older.detailsFetchedAt &&
        older.url===job.url && older.title===job.title)
      job.date=older.date;
  }
  return enriched;
}

export function parseNovaPriloznostSitemap(xml) {
  if (!/<urlset\b/i.test(xml)) throw Error('Nova Priložnost: sitemap manjka');
  const links = new Map();
  for (const block of xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const value = block[1].match(/<loc>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/loc>/i)?.[1]?.trim();
    if (!value) continue;
    let url;
    try { url = new URL(value); } catch { continue; }
    const match = url.pathname.match(/^\/delovno-mesto\/([a-z0-9-]+)\/?$/i);
    if (url.origin !== 'https://novapriloznost.si' || !match) continue;
    url.search = ''; url.hash = '';
    links.set(url.href, { id: 'novapriloznost:' + match[1], url: url.href });
  }
  if (links.size > 300) throw Error('Nova Priložnost: nepričakovano velik seznam');
  return [...links.values()];
}

export function parseNovaPriloznostJob(html, listing, now = Date.now()) {
  let data;
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1]);
      const nodes = Array.isArray(parsed) ? parsed : parsed['@graph'] || [parsed];
      data = nodes.find(item => item && (item['@type'] === 'JobPosting' || item['@type']?.includes?.('JobPosting')));
      if (data) break;
    } catch { /* Neveljavna pomožna shema ni JobPosting. */ }
  }
  if (!data) throw Error('Nova Priložnost: oglas nima strukturiranih podatkov');
  const title = tidy(data.title);
  const until = Date.parse(data.validThrough || '');
  if (!title || !Number.isFinite(until)) throw Error('Nova Priložnost: manjka naslov ali rok');
  if (until < now) return null;
  const places = Array.isArray(data.jobLocation) ? data.jobLocation : [data.jobLocation];
  const address = places[0]?.address;
  const country = typeof address === 'object' ? address?.addressCountry?.name || address?.addressCountry : '';
  if (country && !/^(SI|Slovenia|Slovenija)$/i.test(country)) return null;
  const location = typeof address === 'string' ? address : address?.addressLocality || '';
  // Pri nekaterih oglasih država ni zapisana, čeprav je kraj nedvoumno v tujini.
  // Izločimo samo jasno potrjene tuje kraje; drugih neznanih krajev ne ugibamo.
  if (/\b(?:Stuttgart|München|Munich|Graz|Wien|Vienna|Zagreb|Klagenfurt|Villach|Berlin)\b/i.test(location)) return null;
  const posted = Date.parse(data.datePosted || '');
  return {
    id: listing.id, source: 'Nova Priložnost', title,
    company: tidy(data.hiringOrganization?.name || ''),
    location: tidy(location),
    date: Number.isFinite(posted) ? new Date(posted).toISOString() : '',
    deadline: new Date(until).toISOString(), url: listing.url,
    ...jobPostingDetails(data),
  };
}

export async function getNovaPriloznost() {
  const listings = parseNovaPriloznostSitemap(await getPublicText(NOVA_SITEMAP));
  if (!listings.length) throw Error('Nova Priložnost: ni veljavnih URL-jev v sitemapu');
  const jobs = [];
  for (let i = 0; i < listings.length; i += 3) {
    const batch = await Promise.all(listings.slice(i, i + 3).map(async listing =>
      parseNovaPriloznostJob(await getPublicText(listing.url), listing)));
    jobs.push(...batch.filter(Boolean));
    if (i + 3 < listings.length) await new Promise(resolve => setTimeout(resolve, 200));
  }
  return [...new Map(jobs.map(job => [job.id, job])).values()];
}
