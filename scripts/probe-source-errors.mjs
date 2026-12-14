import { parseManpowerListings, parseManpowerDetails } from '../source/manpower.js';

// Omejeno preverjanje odziva javnih uradnih strani iz GitHub okolja.
// Brez prijave, piškotkov, brskalnika ali obhajanja omejitev 403/429.
// Izpisuje samo strukturo odgovorov, ne vsebine oglasov ali osebnih podatkov.
const candidates = [
  { id: 'agadoPrimary', url: 'https://www.agado.si/iskalci/69/prosta-delovna-mesta' },
  { id: 'agadoSecondary', url: 'https://www.agado.si/Jobs/HomeSearch' },
  { id: 'agadoLanding', url: 'https://www.agado.si/iskalci' },
  { id: 'agadoRobots', url: 'https://www.agado.si/robots.txt' },
  { id: 't2', url: 'https://www.t-2.net/seznam-prostih-delovnih-mest' },
  { id: 't2Detail', url: 'https://www.t-2.net/prosto-delovno-mesto-inzenirka-za-it-sisteme-mz-0326' },
];
for (const item of candidates) {
  const started = Date.now();
  try {
    const response = await fetch(item.url, { redirect: 'manual',
      headers: { accept: 'text/html,text/plain', 'user-agent': 'DeloRadar/0.1 (public job listing audit)' },
      signal: AbortSignal.timeout(15000) });
    const data = { id: item.id, status: response.status, durationMs: Date.now()-started,
      type: String(response.headers.get('content-type')||'').slice(0,100),
      location: String(response.headers.get('location')||'').slice(0,150) };
    if (response.status === 200 && item.id === 'agadoRobots') {
      const robots = await response.text();
      if (Buffer.byteLength(robots) > 250000) throw Error('Prevelik robots.txt');
      data.sitemaps = robots.split(/\r?\n/).filter(line => /^sitemap\s*:/i.test(line))
        .slice(0, 5).map(line => line.slice(0, 180));
      data.hasDisallowRules = /^disallow\s*:/im.test(robots);
    } else if (response.status === 200 && data.type.includes('text/html')) {
      const expected = Number(response.headers.get('content-length')||0);
      if (expected > 1000000) throw Error('Prevelik odgovor');
      const html = await response.text();
      if(Buffer.byteLength(html) > 1000000) throw Error('Prevelik odgovor');
      data.bytes=Buffer.byteLength(html);
      if(item.id.startsWith('agado')){
        data.cards=(html.match(/\bsingle_job_student\b/gi)||[]).length;
        data.jobLinks=(html.match(/\/iskalci\/69\/vsa-prosta-delovna-mesta\/j\d+/gi)||[]).length;
        data.altJobLinks=(html.match(/\/vsa-prosta-delovna-mesta\/j\d+/gi)||[]).length;
        data.genericCards=(html.match(/\/Jobs\/(?:Job|Details|Detail)\//gi)||[]).length;
        data.reportedJobs=Number(html.match(/(?:Trenutno na voljo|Aktualna prosta delovna mesta:?)[^0-9]{0,20}(\d+)/i)?.[1]||0);
        data.title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/<[^>]+>/g,'').slice(0,100);
        data.challenge=/<title[^>]*>\s*One moment,\s*please|cf-chl-|__cf_chl_|challenge-platform|verify you are human|request is being verified/i.test(html);
        data.responseKind=data.challenge?'anti-bot challenge':(data.cards?'job listing':'unrecognized HTML');
      }else{
        data.listHeadings=(html.match(/\bZaposlujemo\b/gi)||[]).length;
        data.jobLinks=(html.match(/href=["'][^"']*prosto-delovno-mesto-[^"']+["']/gi)||[]).length;
        data.jsonLdScripts=(html.match(/type=["']application\/ld\+json["']/gi)||[]).length;
        data.jobPostingSchemas=(html.match(/\bJobPosting\b/gi)||[]).length;
        data.embeddedDescriptionMarkers=(html.match(/PODROČJE DELA|TVOJE NALOGE|KAJ PRIČAKUJEMO|KAJ POTREBUJEŠ/gi)||[]).length;
        data.applicationJsonScripts=(html.match(/type=["']application\/json["']/gi)||[]).length;
        data.scriptCount=(html.match(/<script\b/gi)||[]).length;
        const meta=html.match(/<meta\b(?=[^>]*\bname=["']description["'])(?=[^>]*\bcontent=["']([^"']*)["'])[^>]*>/i);
        data.metaDescriptionChars=meta?.[1]?.length||0;
        data.hasEmbeddedJobDetail=data.embeddedDescriptionMarkers>0||data.jobPostingSchemas>0;
      }
    }
    console.log('DELOLADAR_FAILED_SOURCE_PROBE '+JSON.stringify(data));
  } catch(error) {
    console.log('DELOLADAR_FAILED_SOURCE_PROBE '+JSON.stringify({
      id:item.id, error:String(error?.message||error).slice(0,160),
      durationMs:Date.now()-started }));
  }
}

// Preveri stran 11 in isti podatkovni razpon kot stran 10,
// razdeljen na dve manjši strani po 25. Brez pridobivanja podrobnosti oglasov.
const euresUrl = 'https://europa.eu/eures/api/jv-searchengine/public/jv-search/search';

async function probeEuresPage(page, pageSize, sessionId) {
  const started = Date.now();
  try {
    const body = {
      page, resultsPerPage: pageSize, sortSearch: 'MOST_RECENT', keywords: [],
      publicationPeriod: null, locationCodes: ['si'], occupationUris: [], skillUris: [],
      requiredExperienceCodes: [], positionScheduleCodes: [], sectorCodes: [],
      educationAndQualificationLevelCodes: [], positionOfferingCodes: [], euresFlagCodes: [],
      otherBenefitsCodes: [], requiredLanguages: [], minNumberPost: null,
      sessionId, userPreferredLanguage: null, requestLanguage: 'sl',
    };
    const init = { method: 'POST', signal: AbortSignal.timeout(25000),
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body) };
    let response = await fetch(euresUrl, init);
    if ([500, 502, 503, 504].includes(response.status)) {
      try { await response.body?.cancel(); } catch {}
      await new Promise(resolve => setTimeout(resolve, 5000));
      response = await fetch(euresUrl, init);
    }
    const data = { id: 'euresSearch', page, pageSize, status: response.status,
      durationMs: Date.now()-started,
      type: String(response.headers.get('content-type')||'').slice(0,100) };
    if (response.status === 200 && data.type.includes('json')) {
      const raw = await response.text();
      if (Buffer.byteLength(raw) > 3000000) throw Error('EURES: prevelik diagnostični odgovor');
      const payload = JSON.parse(raw);
      data.numberRecords = Number.isInteger(payload.numberRecords) ? payload.numberRecords : null;
      data.jvsCount = Array.isArray(payload.jvs) ? payload.jvs.length : null;
      data.validShape = Number.isInteger(payload.numberRecords) && Array.isArray(payload.jvs);
      data.firstHitKeys = Object.keys(payload.jvs?.[0] || {}).slice(0, 24);
    } else {
      data.responseKind = data.type.includes('html') ? 'html-error-or-challenge' : 'non-json-error';
    }
    console.log('DELOLADAR_FAILED_SOURCE_PROBE '+JSON.stringify(data));
  } catch(error) {
    console.log('DELOLADAR_FAILED_SOURCE_PROBE '+JSON.stringify({
      id:'euresSearch', page, pageSize, error:String(error?.message||error).slice(0,160) }));
  }
}

const page50Session = 'deloradar-probe-50-' + Date.now();
for (const page of [10, 11]) await probeEuresPage(page, 50, page50Session);
const page25Session = 'deloradar-probe-25-' + Date.now();
for (const page of [19, 20]) await probeEuresPage(page, 25, page25Session);

// Manpower: omejeno preverjanje treh javnih podrobnosti iz prve strani seznama.
// Izpisuje samo status, označevalce strukture in uspešnost parserja; ne izpisuje opisov ali kontaktov.
const manpowerStarted = Date.now();
try {
  const listUrl = 'https://www.manpower.si/sl/delovna-mesta?page=0';
  const listResponse = await fetch(listUrl, {
    headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (public job listing audit)' },
    signal: AbortSignal.timeout(15000),
  });
  const result = {
    id: 'manpowerList', status: listResponse.status,
    durationMs: Date.now() - manpowerStarted,
    type: String(listResponse.headers.get('content-type') || '').slice(0, 100),
  };
  if (listResponse.status === 200 && result.type.includes('html')) {
    const html = await listResponse.text();
    if (Buffer.byteLength(html) > 2_000_000) throw Error('Manpower: prevelik diagnostični seznam');
    const jobs = parseManpowerListings(html);
    result.bytes = Buffer.byteLength(html);
    result.parsedListings = jobs.length;
    result.detailProbes = [];
    for (const job of jobs.slice(0, 3)) {
      const detailStarted = Date.now();
      try {
        const response = await fetch(job.url, {
          headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (public job listing audit)' },
          signal: AbortSignal.timeout(15000),
        });
        const detail = {
          id: job.id, status: response.status,
          durationMs: Date.now() - detailStarted,
          type: String(response.headers.get('content-type') || '').slice(0, 100),
        };
        if (response.status === 200 && detail.type.includes('html')) {
          const body = await response.text();
          if (Buffer.byteLength(body) > 1_000_000) throw Error('Manpower: prevelika podrobnost');
          const heading = body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '';
          const headings = [...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
            .map(match => match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
            .filter(Boolean).slice(0, 12);
          detail.bytes = Buffer.byteLength(body);
          detail.oldMainMarker = /class=["'][^"']*\bjob-posts-page\b/i.test(body);
          detail.oldCtaMarker = /class=["'][^"']*\btalent-db-cta\b/i.test(body);
          detail.hasJobPostingSchema = /\bJobPosting\b/.test(body);
          const schemaNodes = [];
          for (const script of body.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
            try {
              const payload = JSON.parse(script[1]);
              const flatten = value => {
                if (Array.isArray(value)) return value.flatMap(flatten);
                if (!value || typeof value !== 'object') return [];
                return [value, ...(Array.isArray(value['@graph']) ? value['@graph'].flatMap(flatten) : [])];
              };
              schemaNodes.push(...flatten(payload));
            } catch {}
          }
          const normalizeTitle = value => String(value || '').normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
          const posting = schemaNodes.find(node => {
            const types = Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']];
            return types.some(type => String(type || '').toLowerCase() === 'jobposting') &&
              normalizeTitle(node.title) === normalizeTitle(job.title);
          });
          if (posting) {
            const length = value => typeof value === 'string' ? value.length :
              (value && typeof value === 'object' ? JSON.stringify(value).length : 0);
            detail.schemaKeys = Object.keys(posting).slice(0, 40);
            detail.schemaTitleMatches = true;
            detail.schemaUrlMatches = String(posting.url || posting['@id'] || '').replace(/\/$/, '') === job.url.replace(/\/$/, '');
            detail.schemaDescriptionChars = length(posting.description);
            detail.schemaResponsibilitiesChars = length(posting.responsibilities);
            detail.schemaQualificationsChars = length(posting.qualifications);
            detail.schemaBenefitsChars = length(posting.jobBenefits);
            detail.schemaEmploymentType = String(posting.employmentType || '').slice(0, 100);
            detail.schemaDatePosted = String(posting.datePosted || '').slice(0, 30);
            detail.schemaValidThrough = String(posting.validThrough || '').slice(0, 30);
          }
          detail.headingPresent = Boolean(heading);
          detail.sectionHeadings = headings;
          detail.parserAccepted = Boolean(parseManpowerDetails(body, job));
        }
        result.detailProbes.push(detail);
      } catch (error) {
        result.detailProbes.push({
          id: job.id, error: String(error?.message || error).slice(0, 140),
          durationMs: Date.now() - detailStarted,
        });
      }
    }
  }
  console.log('DELOLADAR_MANPOWER_PROBE ' + JSON.stringify(result));
} catch (error) {
  console.log('DELOLADAR_MANPOWER_PROBE ' + JSON.stringify({
    id: 'manpowerList', error: String(error?.message || error).slice(0, 140),
    durationMs: Date.now() - manpowerStarted,
  }));
}

