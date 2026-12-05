// Največ ena javna stran Kariera.si, brez ponavljanja blokad.
const snapResp=await fetch('https://machinefhead.github.io/deloradar-si/jobs.json',{
 headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!snapResp.ok||Number(snapResp.headers.get('content-length')||0)>35000000)throw Error('Ni posnetka');
const bytes=await snapResp.arrayBuffer();if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
const job=snap.jobs.find(j=>j.source==='Kariera.si'&&!j.company&&
 /^https:\/\/www\.kariera\.si\/sl\/delovno-mesto\/kari[a-f0-9]+\/?$/i.test(j.url||''));
if(!job)throw Error('Ni primernega oglasa Kariera.si');
let response;
try{response=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(16000),
 headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}})}
catch(e){
console.log('KARIERA COMPANY PROBE '+JSON.stringify({networkError:String(e.cause?.code||e.message).slice(0,100)}));process.exit(0)}
if(response.status!==200){console.log('KARIERA COMPANY PROBE '+JSON.stringify({status:response.status}));process.exit(0)}
const html=await response.text();if(html.length>1800000)throw Error('Prevelika stran');
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
const canonical=html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
const heading=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
const ld=[];
for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
 try{const x=JSON.parse(m[1]);for(const obj of Array.isArray(x)?x:(Array.isArray(x?.['@graph'])?x['@graph']:[x])){
  if(obj&&typeof obj==='object')ld.push({type:obj['@type'],fields:Object.keys(obj).slice(0,35),
   hasHiringOrg:!!obj.hiringOrganization,hasEmployer:!!obj.employer});}
 }catch{}
}
const classes=[...new Set([...html.matchAll(/class=["']([^"']{3,110})["']/gi)].map(m=>m[1])
 .filter(x=>/employer|company|brand|organization|business|jobdetail|details-post-data|post-block/i.test(x)))].slice(0,30);
const metadata=[...html.matchAll(/<(?:strong|h[2-5]|dt|th)\b[^>]*>([\s\S]*?)<\/(?:strong|h[2-5]|dt|th)>/gi)]
 .map(m=>clean(m[1])).filter(v=>v.length<75&&/podjetj|delodajal|naročnik|zaposlitev|delo|posred/i.test(v)).slice(0,22);
const detailStart=html.indexOf('details-post-data');
const detailEnd=html.indexOf('/sl/oddaj-prijavo/',detailStart);
const areas=[...html.matchAll(/\bPodjetje\b/gi)].slice(0,12).map(m=>{
 const from=Math.max(0,m.index-210),to=Math.min(html.length,m.index+240);
 const slice=html.slice(from,to);
 return {index:m.index,inDetail:detailStart>=0&&m.index>=detailStart&&
  (detailEnd<0||m.index<detailEnd),
  tags:[...slice.matchAll(/<([a-z0-9]+)\b([^>]*?)>/gi)].slice(0,12)
   .map(x=>({tag:x[1],class:x[2].match(/\bclass=["']([^"']+)["']/i)?.[1]||''})),
  text:clean(slice).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'').slice(0,145)};
});
console.log('KARIERA COMPANY CONTEXT '+JSON.stringify({detailStart,detailEnd,count:areas.length,areas}));
console.log('KARIERA COMPANY PROBE '+JSON.stringify({status:200,htmlLength:html.length,
 titleMatched:heading===job.title,canonicalMatched:canonical?.replace(/\/$/,'')===job.url.replace(/\/$/,''),
 ld,classes,metadata}));
