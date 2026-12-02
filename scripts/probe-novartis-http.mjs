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
