// Enkratni, omejeni diagnostični HTTP GET uradnega slovenskega iskalnika.
// Ne zažene zajema, ne shranjuje oglasov, brez brskalnika in brez preusmeritev.
const URL_OFFICIAL = 'https://www.novartis.com/si-sl/kariera/iskanje-kariere?country%5B0%5D=LOC_SI&field_job_posted_date=All&op=Submit&order=Datum+objave+&page=0&search_api_fulltext=&sort=asc';
const response = await fetch(URL_OFFICIAL, {
  redirect: 'manual', signal: AbortSignal.timeout(20000),
  headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (public job listing audit)' },
});
if (response.status !== 200 || response.headers.get('location')) {
  throw Error('Novartis javni vir ni dosegljiv: HTTP ' + response.status +
    (response.headers.get('location') ? ' preusmeritev' : ''));
}
if (!String(response.headers.get('content-type') || '').toLowerCase().includes('html')) {
  throw Error('Novartis ni vrnil HTML');
}
if (Number(response.headers.get('content-length') || 0) > 2500000) {
  throw Error('Novartis HTTP odgovor je prevelik');
}
const html = await response.text();
if (Buffer.byteLength(html) > 2500000) throw Error('Novartis odgovor je prevelik');
const visible = html.match(/Showing\s+(\d+)\s+results?/i)?.[1] || null;
const jobRefs = [...new Set([...html.matchAll(/(?:req-|REQ-)(\d{6,12})/g)].map(x => x[1]))];
const jobPaths = [...new Set([...html.matchAll(/href=["']([^"']*\/(?:careers\/career-search\/job\/details|kariera\/[^"']*\/job\/details)\/req-[^"'<>]+)["']/gi)].map(x => x[1]))];
const firstRow = html.match(/<tbody\b[^>]*>[\s\S]*?(<tr\b[^>]*>[\s\S]*?<\/tr>)/i)?.[1] || '';
const cells = [...firstRow.matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi)].map(m=>({
  classes: (m[1].match(/class=["']([^"']+)/i)?.[1]||'').slice(0,200),
  text: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g,' ').trim().slice(0,140),
}));
console.log('NOVARTIS_LOCATION_CELLS ' + JSON.stringify(cells));
const tables = (html.match(/<table\b/gi) || []).length;
const rows = (html.match(/<tr\b/gi) || []).length;
const firstRef = html.search(/req-\d{6,}/i);
const sample = firstRef >= 0 ? html.slice(Math.max(0, firstRef - 450),
  Math.min(html.length, firstRef + 350)).replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/\s+/g, ' ').slice(0, 800) : '';
const result = {
  status: response.status, byteLength: Buffer.byteLength(html),
  title: (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').slice(0, 150),
  listingsReported: visible, tables, tableRows: rows,
  officialReqIds: jobRefs.length, officialDetailHrefCount: jobPaths.length,
  firstHref: jobPaths[0]?.slice(0, 220) || '',
  sampleAroundFirstOfficialId: sample,
};
console.log('NOVARTIS_JAVNI_HTTP_PROBE ' + JSON.stringify(result));
if (!jobRefs.length || !jobPaths.length) {
  throw Error('Novartis: uradni javni HTML nima preverljivih ID-jev in povezav');
}
const selectedUrl = new URL(jobPaths[0], URL_OFFICIAL);
if (selectedUrl.hostname !== 'www.novartis.com' ||
    !/^\/si-sl\/careers\/career-search\/job\/details\/req-\d{6,12}-[a-z0-9-]+$/.test(selectedUrl.pathname)) {
  throw Error('Novartis: neveljavna uradna detail povezava');
}
const detailResponse = await fetch(selectedUrl, {redirect:'manual',
  signal:AbortSignal.timeout(20000),headers:{accept:'text/html',
    'user-agent':'DeloRadar/0.1 (public job listing audit)'}});
if(detailResponse.status !== 200 || detailResponse.headers.get('location') ||
    Number(detailResponse.headers.get('content-length') || 0) > 800000) {
  throw Error('Novartis detail nedosegljiv ali predolg: ' + detailResponse.status);
}
const detailHtml = await detailResponse.text();
if (Buffer.byteLength(detailHtml) > 800000) throw Error('Novartis detail prevelik');
const rid=selectedUrl.pathname.match(/req-(\d{6,12})-/)[1];
const structured=[...detailHtml.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  .map(x=>{try{return JSON.parse(x[1])}catch{return null}}).filter(Boolean);
const snippets=Object.fromEntries(['About the Role','Povzetek','Job ID','REQ-'+rid,
  'Salary','job-description','job-details'].map(key=>{
   const ix=detailHtml.toLowerCase().indexOf(key.toLowerCase());
   return [key,ix<0?'':detailHtml.slice(Math.max(0,ix-170),Math.min(ix+260,detailHtml.length))
     .replace(/\s+/g,' ').slice(0,430)];
}));
const check={status:detailResponse.status,bytes:Buffer.byteLength(detailHtml),
  idVerified:detailHtml.includes('REQ-'+rid),
  h1:(detailHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||'').replace(/<[^>]+>/g,'').trim().slice(0,180),
  ldTypes:structured.map(x=>x['@type']||x['@graph']?.map(y=>y['@type'])).slice(0,6),
  snippets};
console.log('NOVARTIS_URADNI_DETAIL_PROBE '+JSON.stringify(check));
if (!check.idVerified||!check.h1)throw Error('Novartis: ID/naslov detail ni potrjen');

