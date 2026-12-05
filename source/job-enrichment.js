import { jobPostingDetails, readableJobText } from './job-details.js';

// Podatke dopolnimo samo iz običajnih javnih prikazov posameznih razpisov.
// Kontaktov posameznikov in osebnih podatkov prijaviteljev ne zbiramo.
const FIELDS = [
  'description', 'summary', 'responsibilities', 'requirements', 'benefits', 'skills',
  'employmentType', 'contractType', 'contractDuration', 'workHours', 'workplaceType',
  'workplaceAddress', 'education', 'experience', 'salary', 'incentives', 'jobCategory',
  'location', 'locations', 'company', 'date',
  'deadline', 'detailsFetchedAt',
];

function text(value, maximum = 25000) {
  return readableJobText(value).slice(0, maximum).trim();
}

function translated(value) {
  if (Array.isArray(value)) return value.map(translated).filter(Boolean).join('\n');
  if (!value || typeof value !== 'object') return text(value);
  return text(value.translation || value.name || '');
}

function isoDate(value) {
  const parsed = Date.parse(String(value || ''));
  return Number.isFinite(parsed) ? new Date(parsed).toISOString().slice(0, 10) : '';
}

export function parseMojeDeloDetails(response, job) {
  const data = response?.data;
  const identifier = String(job?.id || '').replace(/^mojedelo:/, '');
  if (!data || String(data.id || '') !== identifier) return null;
  const localized = Array.isArray(data.jobAdTranslations) ?
    data.jobAdTranslations.find(entry => entry?.title === job.title) || data.jobAdTranslations[0] || {} : {};
  const field = name => text(data[name] || localized[name]);
  const details = {
    description: field('jobDescription'),
    summary: field('adSummary'),
    requirements: field('weExpect'),
    benefits: field('weOffer'),
    employmentType: translated(data.employmentTypes),
    workHours: translated(data.workTime),
    workplaceType: translated(data.workModes),
    education: translated(data.educationLevels),
    experience: translated(data.totalWorkExperience),
    jobCategory: translated(data.jobCategories),
    deadline: isoDate(data.endDate),
  };
  // Zapis o delodajalcu je lahko tudi osebni kontakt; uporabimo le podatke oglasa.
  if (!details.description && !details.summary && !details.requirements && !details.benefits) return null;
  // Trajanje le, kadar ga izrecno določa besedilo vrste zaposlitve.
  const types = details.employmentType.split('\n').map(s => s.trim());
  const fixed = types.some(s => /\b(?:nedoločen|nedoločenega)\b/i.test(s));
  const limited = types.some(s => /(?:^|[\s,])določen(?:ega)?(?:[\s,.]|$)/i.test(s));
  if (fixed !== limited) details.contractDuration = fixed ? 'Nedoločen čas' : 'Določen čas';
  return Object.fromEntries(Object.entries(details).filter(([, value]) => !!value));
}

function postingNodes(payload) {
  if (Array.isArray(payload)) return payload.flatMap(postingNodes);
  if (!payload || typeof payload !== 'object') return [];
  const nested = Array.isArray(payload['@graph']) ? payload['@graph'].flatMap(postingNodes) : [];
  return [payload, ...nested];
}

function isJobPosting(value) {
  const types = Array.isArray(value?.['@type']) ? value['@type'] : [value?.['@type']];
  return types.some(type => String(type || '').toLowerCase() === 'jobposting');
}

export function parseZaposlitevInfoDetails(html, job, now = Date.now()) {
  const scripts = [...String(html).matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const postings = scripts.flatMap(match => {
    try { return postingNodes(JSON.parse(match[1])).filter(isJobPosting); }
    catch { return []; }
  });
  const title = text(job?.title).toLocaleLowerCase('sl');
  const posting = postings.find(item => text(item.title).toLocaleLowerCase('sl') === title);
  if (!posting) return null;
  const details = jobPostingDetails(posting);
  const deadline = isoDate(posting.validThrough);
  if (deadline && Date.parse(deadline + 'T23:59:59Z') >= now) details.deadline = deadline;
  if (!Object.keys(details).length) return null;
  return details;
}

function sameJobTitle(htmlTitle, jobTitle) {
  const normalized = value => text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
  return normalized(htmlTitle) === normalized(jobTitle);
}

export function parseKarieraDetails(html, job) {
  const title = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (!title || !sameJobTitle(title, job?.title)) return null;
  const key = String(job?.url || '').match(/\/sl\/delovno-mesto\/(kari[a-f0-9]+)/i)?.[1];
  const start = html.indexOf('details-post-data');
  if (!key || start < 0) return null;
  const end = html.indexOf('/sl/oddaj-prijavo/' + key, start);
  if (end <= start || end - start > 70000) return null;
  const body = html.slice(start, end);
  const sections = body.split(/(?=<div\b[^>]*class=["'][^"']*\bpost-block\b)/i).slice(1);
  const details = {};
  for (const block of sections) {
    const heading = block.match(/<h4\b[^>]*class=["'][^"']*\bblock-title\b[^"']*["'][^>]*>([\s\S]*?)<\/h4>/i)?.[1];
    if (!heading) {
      const intro = text(block);
      if (intro && !details.description) details.description = intro;
      continue;
    }
    const content = text(block.slice(block.indexOf('</h4>') + 5));
    if (!content) continue;
    const name = text(heading).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/nudimo|ponujamo|ugodnost/.test(name)) details.benefits = content;
    else if (/nalog|odgovornost|delo bo/.test(name)) details.responsibilities = content;
    else if (/pricakujemo|zahtev|pogoj/.test(name)) details.requirements = content;
  }
  return Object.keys(details).length ? details : null;
}

export function parseOptiusDetails(html, job) {
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
  if (!canonical || canonical.replace(/\/$/, '') !== String(job?.url || '').replace(/\/$/, '')) return null;
  const title = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (!title || !sameJobTitle(title, job?.title)) return null;
  const section = /<h3\b[^>]*class=["'][^"']*\bsection-title\b[^"']*["'][^>]*>([\s\S]*?)<\/h3>\s*<\/div>\s*<div\b[^>]*class=["']col-right["'][^>]*>([\s\S]*?)<\/div>/gi;
  const details = {};
  for (const match of html.matchAll(section)) {
    const heading = text(match[1]).toLocaleLowerCase('sl');
    const content = text(match[2]);
    if (!content) continue;
    if (heading.includes('opis delovnega mesta')) details.description = content;
    else if (heading.includes('pričakujemo') || heading.includes('zahtevamo')) details.requirements = content;
    else if (heading.includes('ponujamo') || heading.includes('nudimo')) details.benefits = content;
  }
  // Dejanski kraj je objavljen v meta bloku iste preverjene strani.
  for (const match of html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
    const value = text(match[1]).replace(/\s+/g, ' ').trim();
    const place = value.match(/^Kraj dela\s*:?\s*(.{2,120})$/i);
    if (place) {
      details.location = place[1].trim();
      break;
    }
  }
  return details.description ? details : null;
}

export function reuseJobDetails(job, previous, now = Date.now()) {
  if (!previous || previous.source !== job.source || previous.title !== job.title ||
      (previous.date && job.date && previous.date !== job.date) ||
      !previous.detailsFetchedAt || !Number.isFinite(Date.parse(previous.detailsFetchedAt)) ||
      Date.parse(previous.detailsFetchedAt) > now || now - Date.parse(previous.detailsFetchedAt) > 30 * 86400000) return null;
  const fields = {};
  for (const field of FIELDS) if (previous[field] !== undefined && previous[field] !== null && previous[field] !== '') fields[field] = previous[field];
  if (fields.deadline && Date.parse(fields.deadline + 'T23:59:59Z') < now) delete fields.deadline;
  return fields.description || fields.summary || fields.requirements || fields.benefits ? fields : null;
}

export async function enrichJobsProgressively(jobs, previousJobs, options) {
  const { name, limit, concurrency = 3, getDetails, parseDetails, now = Date.now() } = options;
  const previous = new Map(previousJobs.map(job => [job.id, job]));
  const results = jobs.map(job => ({ ...job }));
  const pending = [], refresh = [];
  let cached = 0, updated = 0, failed = 0, deferred = 0, attempted = 0, accessLimited = false;
  results.forEach((job, index) => {
    const older = previous.get(job.id);
    const reused = reuseJobDetails(job, older, now);
    const recentlyChecked = older?.detailsCheckedAt && Number.isFinite(Date.parse(older.detailsCheckedAt)) &&
      now >= Date.parse(older.detailsCheckedAt) && now - Date.parse(older.detailsCheckedAt) < 86400000;
    if (reused) {
      // Svež seznam ima prednost pred starimi lokacijami in delodajalci.
      for (const key of ['location', 'locations', 'company', 'date', 'deadline'])
        if (job[key]?.length) delete reused[key];
      Object.assign(job, reused);
      if (job.descriptionIsPartial && reused.description) {
        job.descriptionIsPartial = false;
        job.descriptionOrigin = 'verified-detail-page';
      }
      if (older.detailsCheckedAt) job.detailsCheckedAt = older.detailsCheckedAt;
      cached++;
      if (now - Date.parse(older.detailsFetchedAt) > 14 * 86400000 && !recentlyChecked) refresh.push(index);
    } else if (older?.title === job.title && older.source === job.source && recentlyChecked) {
      job.detailsCheckedAt = older.detailsCheckedAt;
      deferred++;
    } else pending.push(index);
  });
  // Najprej dopolnjujemo še nepokrite oglase; vmes ne obremenjujemo istih URL-jev.
  const queue = pending.concat(refresh);
  for (let start = 0; start < Math.min(queue.length, limit); start += concurrency) {
    const slice = queue.slice(start, Math.min(start + concurrency, limit));
    const batch = await Promise.allSettled(slice.map(async index => {
      const job = results[index];
      job.detailsCheckedAt = new Date(now).toISOString();
      const raw = await getDetails(job);
      const details = parseDetails(raw, job, now);
      if (!details) return false;
      Object.assign(job, details, { detailsFetchedAt: new Date(now).toISOString() });
      if (job.descriptionIsPartial && details.description) {
        job.descriptionIsPartial = false;
        job.descriptionOrigin = 'verified-detail-page';
      }
      return true;
    }));
    attempted += slice.length;
    batch.forEach(result => result.status === 'fulfilled' && result.value ? updated++ : failed++);
    // Uradni vir zavrne promet: takoj končaj ta vir, ne ponavljaj še preostalih zahtev.
    if (batch.some(result => result.status === 'rejected' &&
      /(?:^|\D)(?:401|403|429|451)(?:\D|$)|rate.limit|robots\.txt/i.test(
        String(result.reason?.message || result.reason)))) {
      accessLimited = true;
      console.warn('DeloRadar: ' + name + ' podrobnosti: vir je omejil dostop; ostale zahteve preskočene.');
      break;
    }
    if (start + concurrency < Math.min(queue.length, limit)) await new Promise(resolve => setTimeout(resolve, 120));
  }
  const remaining = Math.max(0, queue.length - attempted);
  // Samo števci, brez identitet oseb in brez podrobnih URL-jev. Meritev
  // preživi zbiralnik, tudi kadar so prebrani opisi že predpomnjeni.
  Object.defineProperty(results, 'captureProgress', {
    value: { attempted, updated, cached, failed, deferred, remaining, accessLimited },
    enumerable: false,
  });
  console.log(`DeloRadar: ${name} podrobnosti: ${updated} pridobljenih/osveženih, ${cached} iz predhodnega zajema, ${failed} neuspešnih, ${deferred} začasno odloženih, ${remaining} za pozneje.`);
  return results;
}


function stripPublishedContacts(value) {
  return text(value).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g, '')
    .replace(/[ \t]{2,}/g, ' ').trim();
}



// IščiDelo: uradni JSON-LD posameznega oglasa. Kanonični URL in oba
// naziva se morajo ujemati; sosednji oglasi/obrazci ne postanejo del opisa.
export function parseIscideloDetails(html, job, now = Date.now()) {
  if(job?.source!=='IščiDelo' ||
      !/^https:\/\/iscidelo\.com\/delovna-mesta\/[^/?#]+\/?$/.test(job.url||''))return null;
  const canonical=html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
  if(!canonical||canonical.replace(/\/$/,'')!==job.url.replace(/\/$/,''))return null;
  const h1=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if(!h1||!sameJobTitle(h1,job.title))return null;
  const postings=[...String(html).matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(m=>{try{return postingNodes(JSON.parse(m[1])).filter(isJobPosting)}catch{return []}});
  const posting=postings.find(x=>sameJobTitle(x.title,job.title));
  if(!posting)return null;
  const due=Date.parse(posting.validThrough||'');
  if(Number.isFinite(due)&&due<now)return null;
  const details=jobPostingDetails(posting);
  details.description=stripPublishedContacts(details.description||'').slice(0,20000);
  if(details.description.length<60)return null;
  const root=contentOfClassDiv(html,'legacy-job-content');
  if(root){
    for(const block of root.matchAll(/<h([2-3])\b[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[2-3]\b|$)/gi)){
      const heading=stripPublishedContacts(block[2]).normalize('NFD')
        .replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
      const content=stripPublishedContacts(block[3]).slice(0,10000);
      if(!content)continue;
      let target='';
      if(/^(?:tvoje|vase|delovne)\s+naloge\b|^odgovornosti\b/.test(heading))target='responsibilities';
      else if(/^(?:nasa pricakovanja|pricakujemo|zahteve|pogoji)\b/.test(heading))target='requirements';
      else if(/^(?:nasa ponudba|ugodnosti v podjetju|nudimo|ponujamo)\b/.test(heading))target='benefits';
      else if(/^placa in pogoji\b/.test(heading))target='incentives';
      else if(/^o delovnem mestu\b/.test(heading))target='summary';
      if(target)details[target]=[details[target],content].filter(Boolean).join('\n\n').slice(0,16000);
    }
  }
  for(const field of ['summary','requirements','benefits','responsibilities','incentives',
    'workHours','employmentType','education','experience','skills']){
    if(typeof details[field]==='string')details[field]=stripPublishedContacts(details[field]);
  }
  const org=text(posting.hiringOrganization?.name,180);
  if(org)details.company=org;
  const places=Array.isArray(posting.jobLocation)?posting.jobLocation:[posting.jobLocation];
  const cities=[...new Set(places.map(x=>x?.address||{}).filter(a=>{
    const c=a.addressCountry?.name||a.addressCountry||'';
    return !c||/^(SI|Slovenia|Slovenija)$/i.test(String(c));
  }).map(a=>text(a.addressLocality,120)).filter(Boolean))];
  if(cities.length) {
    details.location=cities.join(', ').slice(0,250);
    details.locations=cities;
  }
  const posted=Date.parse(posting.datePosted||'');
  if(Number.isFinite(posted))details.date=new Date(posted).toISOString();
  if(Number.isFinite(due))details.deadline=new Date(due).toISOString().slice(0,10);
  return details;
}

// GOV.SI: neposredna stran je preverjena s kanonično povezavo.
// Podatke beremo le iz javnih vsebinskih odsekov; kontaktov ne izvažamo.
export function parseGovDetails(html, job) {
  if (job?.source !== 'GOV.SI' ||
      !/^https:\/\/www\.gov\.si\/zbirke\/delovna-mesta\/[^/?#]+\/?$/.test(job.url || '')) return null;
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
  if (!canonical || canonical.replace(/\/$/, '') !== job.url.replace(/\/$/, '')) return null;
  const article = html.match(/<article\b[^>]*class=["'][^"']*\bemployment-page\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i)?.[1];
  if (!article) return null;
  const details = {};
  const blocks = [...article.matchAll(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[2-4]\b|$)/gi)];
  for (const block of blocks) {
    const heading = stripPublishedContacts(block[2]).toLocaleLowerCase('sl')
      .replace(/\s+/g,' ').replace(/:\s*$/,'').trim();
    const content = stripPublishedContacts(block[3]).slice(0, 12000);
    if (!content) continue;
    let field = '';
    if (/^opis (?:delovnega mesta|dela)\b/.test(heading)) field = 'description';
    else if (/^(?:delovne|ključne|glavne)\s+naloge\b|^naloge delovnega mesta\b/.test(heading))
      field = 'responsibilities';
    else if (/^(?:zahteve za prijavo|pogoji za opravljanje dela|pogoji za zasedbo|zaželena znanja|posebni pogoji)\b/.test(heading))
      field = 'requirements';
    else if (/^(?:nudimo|ponujamo|kaj nudimo|naša ponudba)\b/.test(heading))
      field = 'benefits';
    if (field) details[field] = [details[field], content].filter(Boolean).join('\n\n').slice(0, 16000);
  }
  // Novi uradni razpisi pogosto nimajo naslova "Opis delovnega mesta":
  // objavijo ločene razdelke "Ključne naloge", "Pogoji ..." in "Nudimo".
  // Kot opis smemo uporabiti samo te razdelke, ne prijavnih postopkov,
  // kontaktov in splošnih pojasnil.
  if (!details.description) {
    const combined = [details.responsibilities, details.requirements, details.benefits]
      .filter(Boolean).join('\n\n').slice(0,20000);
    if (combined.length >= 50) details.description = combined;
  }
  // Kraj je izrecno naveden v uradni stranski tabeli posameznega razpisa.
  // Ne sklepamo ga iz imena ministrstva, naslova ali kraja prijave.
  const info = article.match(/<ul\b[^>]*class=["'][^"']*\bemployment-info\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i)?.[1] || '';
  const place = info.match(/<li\b[^>]*>\s*<strong\b[^>]*>\s*Kraj opravljanja dela\s*<\/strong>\s*<span\b[^>]*>([\s\S]*?)<\/span>\s*<\/li>/i)?.[1];
  const location = stripPublishedContacts(place || '').slice(0, 250);
  if (location && location.length >= 2 && !/\b(?:telefon|e-pošta|kontakt)\b/i.test(location)) {
    details.location = location;
  }
  return Object.keys(details).length ? details : null;
}

// Rekruter: JobPosting JSON-LD z uradne posamezne strani oglasov.
// Naziv mora sovpadati z RSS; drugačen oglas nikoli ne podeduje podrobnosti.
export function parseRekruterDetails(html, job, now = Date.now()) {
  if (job?.source !== 'Rekruter' ||
      !/^https:\/\/zaposlitev\.rekruter\.si\/jobs\/\d+-[^/?#]+\/?$/.test(job.url || '')) return null;
  const postings = [...String(html).matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(match => { try { return postingNodes(JSON.parse(match[1])).filter(isJobPosting); } catch { return []; } });
  const posting = postings.find(p => sameJobTitle(p.title, job.title));
  if (!posting) return null;
  const details = jobPostingDetails(posting);
  if (!details.description || details.description.length < 20) return null;
  for (const key of ['description','requirements','responsibilities','benefits']) {
    if (details[key]) details[key] = stripPublishedContacts(details[key]);
  }
  const company = text(posting.hiringOrganization?.name);
  if (company) details.company = company.slice(0, 180);
  const addresses = (Array.isArray(posting.jobLocation) ? posting.jobLocation : [posting.jobLocation])
    .map(x => x?.address || {}).filter(a => {
      const country = a?.addressCountry?.name || a?.addressCountry || '';
      return !country || /^(SI|Slovenia|Slovenija)$/i.test(String(country));
    });
  const cities = [...new Set(addresses.map(a => text(a?.addressLocality)).filter(Boolean))];
  if (cities.length) details.location = cities.join(', ').slice(0, 250);
  const published = Date.parse(posting.datePosted || '');
  if (Number.isFinite(published)) details.date = new Date(published).toISOString();
  const due = Date.parse(posting.validThrough || '');
  if (Number.isFinite(due) && due >= now) details.deadline = new Date(due).toISOString().slice(0, 10);
  return details;
}


// Mercator: na javni strani oglasa je článek z izvirnim opisom.
// Izključimo prijavni obrazec in ne pripišemo besedila drugega razpisa.
export function parseMercatorDetails(html, job) {
  if (job?.source !== 'Mercator' ||
      !/^https:\/\/www\.mercatorgroup\.si\/sl\/kariera\/prosta-delovna-mesta\/[^?#]+\/$/.test(job.url || '')) return null;
  const article = String(html).match(/<article\b[^>]*class=["'][^"']*\bcontent\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i)?.[1];
  if (!article) return null;
  const heading = article.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i)?.[1];
  if (!sameJobTitle(heading, job.title)) return null;
  const withoutForm = article.split(/<(?:div|form)\b[^>]*class=["'][^"']*\bjob-form\b/i)[0]
    .replace(/<h[12]\b[^>]*>[\s\S]*?<\/h[12]>/i, '');
  const description = stripPublishedContacts(withoutForm).slice(0, 12000);
  return description.length >= 40 ? { description } : null;
}

// Kolektor: uradna kanonična stran, naslov in razdelki z nalogami,
// zahtevami ter ponudbo. Stranske novice in kontakti se ne zbirajo.
export function parseKolektorDetails(html, job) {
  if (job?.source !== 'Kolektor' ||
      !/^https:\/\/www\.kolektor\.com\/sl\/o-nas\/kadri-in-izobrazevanje\/[^?#]+\/?$/.test(job.url || '')) return null;
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
  if (!canonical || canonical.replace(/\/$/,'') !== job.url.replace(/\/$/,'')) return null;
  const article = String(html).match(/<article\b[^>]*class=["'][^"']*\bnewsDetail\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i)?.[1];
  if (!article) return null;
  const h1 = article.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (!sameJobTitle(h1, job.title)) return null;
  const side = article.search(/<h[2-4]\b[^>]*>\s*Ne spreglej\b/i);
  const relevant = side>=0?article.slice(0,side):article;
  const detail = {};
  const summary = relevant.match(/<div\b[^>]*class=["'][^"']*\bsummary\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
  const intro = stripPublishedContacts(summary||'');
  for(const block of relevant.matchAll(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[2-4]\b|$)/gi)){
    const label=stripPublishedContacts(block[2]).toLocaleLowerCase('sl');
    const content=stripPublishedContacts(block[3]).slice(0,8000);
    if(!content)continue;
    if(/zaupali vam bomo|naloge na naslednjih/.test(label))detail.responsibilities=content;
    else if(/idealnega sodelavca|če imate|zahteve|pričakujemo/.test(label))detail.requirements=content;
    else if(/nudimo|ponujamo/.test(label))detail.benefits=content;
  }
  const description=[intro,detail.responsibilities,detail.requirements,detail.benefits].filter(Boolean).join('\n\n').slice(0,14000);
  return description.length>=50?{description,...detail}:null;
}


// Varno izlušči en označen HTML div z vsemi vgnezdenimi divi.
// Ne prebiramo sosednjih razpisov, prijavnih obrazcev ali kontaktov.
export function contentOfClassDiv(html, classToken) {
  const elements=/<\/?div\b[^>]*>/gi;
  let tag;
  while ((tag=elements.exec(html))) {
    if (tag[0].startsWith('</')) continue;
    const attr=tag[0].match(/\bclass\s*=\s*(["'])([^"']+)\1/i)?.[2]||'';
    if (!attr.split(/\s+/).includes(classToken)) continue;
    const begin=elements.lastIndex;
    let depth=1, next;
    while ((next=elements.exec(html))) {
      depth += next[0].startsWith('</')?-1:1;
      if (depth===0) return next.index-begin<=60000?html.slice(begin,next.index):'';
    }
    return '';
  }
  return '';
}

function publicJobText(value, maxLength = 14000) {
  return readableJobText(value)
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g, '')
    .replace(/[ \t]{2,}/g, ' ').trim().slice(0,maxLength);
}

// Nove zaposlitve: razdelki MyListing (na dejanskem oglasu potrjeni
// block-field-job_description ter block-field-pricakujemo).
export function parseNoveDetails(html, job) {
  if (job?.source !== 'Nove zaposlitve' ||
      !/^https:\/\/novezaposlitve\.si\/razisci\/delovna-mesta\/[a-z0-9-]+\/?$/i.test(job.url||'')) return null;
  const heading=String(html).match(/<h1\b[^>]*class=["'][^"']*\bcase27-primary-text\b[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (!heading || !sameJobTitle(heading,job.title)) return null;
  const bodyFor=token=>{
    const block=contentOfClassDiv(html,'block-field-'+token);
    return block?publicJobText(contentOfClassDiv(block,'pf-body')):'';
  };
  const description=bodyFor('job_description');
  const requirements=bodyFor('pricakujemo');
  const benefits=bodyFor('ponujamo')||bodyFor('nudimo');
  const responsibilities=bodyFor('delovne_naloge')||bodyFor('naloge');
  const combined=[description,responsibilities,requirements,benefits].filter(Boolean).join('\n\n').slice(0,20000);
  if(combined.length<50 || !description) return null;
  return {description:combined,...(requirements?{requirements}:{}),
    ...(benefits?{benefits}:{}),...(responsibilities?{responsibilities}:{})};
}

// Atama: samo tabela podrobnosti v potrjenem izvornem oglasu (ne footer ali
// druge karierne kartice). Podjetje v oglasu je lahko anonimno, zato ga ne ugibamo.
export function parseAtamaDetails(html, job, now = Date.now()) {
  if(job?.source!=='Atama' ||
      !/^https:\/\/atama\.si\/S2210\/D\d+\/[^?#]+$/i.test(job.url||'')) return null;
  const main=contentOfClassDiv(String(html),'pos_zaposlitev');
  const heading=main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if(!heading||!sameJobTitle(heading,job.title))return null;
  const table=main.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i)?.[1]||'';
  if(!table)return null;
  const fields=new Map();
  for(const row of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
    const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
    if(cells.length!==2)continue;
    const key=publicJobText(cells[0][1],120).toLocaleLowerCase('sl').replace(/\s*:\s*$/,'');
    if(!key||key.includes('kontakt')||key.includes('prijav'))continue;
    const value=key==='veljavnost oglasa' ? readableJobText(cells[1][1]).trim() : publicJobText(cells[1][1]);
    if(value)fields.set(key,value);
  }
  const about=fields.get('o podjetju')||'';
  const responsibilities=fields.get('delovno mesto')||'';
  const requirements=fields.get('pričakovana znanja in izkušnje')||'';
  const benefits=fields.get('ponudba zajema')||'';
  const description=[about,responsibilities,requirements,benefits].filter(Boolean).join('\n\n').slice(0,20000);
  if(description.length<50||!responsibilities)return null;
  const details={description, responsibilities,
    ...(requirements?{requirements}:{}),...(benefits?{benefits}:{})};
  const named={
    location: 'kraj dela', jobCategory:'področja dela', education:'zahtevana izobrazba',
    experience:'delovne izkušnje', workHours:'delovni čas',
    employmentType:'oblika zaposlitve',
  };
  for(const [field,key] of Object.entries(named)){
    if(fields.get(key))details[field]=fields.get(key);
  }
  if(/\bnedoločen(?:ega)?\b/i.test(details.employmentType||''))details.contractDuration='Nedoločen čas';
  else if(/\bdoločen(?:ega)?\b/i.test(details.employmentType||''))details.contractDuration='Določen čas';
  const rawDate=fields.get('veljavnost oglasa')||'';
  const date=rawDate.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/);
  if(date){
    const y=Number(date[3]),m=Number(date[2]),d=Number(date[1]);
    const valid=new Date(Date.UTC(y,m-1,d));
    if(valid.getUTCFullYear()===y && valid.getUTCMonth()+1===m && valid.getUTCDate()===d){
      const iso=valid.toISOString().slice(0,10);
      details.deadline=iso; // Ohranimo izvirni datum, tudi če je objava na portalu zastarela.
    }
  }
  return details;
}
