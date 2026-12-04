// Največ ena posamezna uradna javna podstran IščiDelo. Brez
// prijave, brez 403 ponovitev in brez zbiranja osebnih podatkov.
const result=await fetch('https://machinefhead.github.io/deloradar-si/jobs.json',{
  headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!result.ok||Number(result.headers.get('content-length')||0)>35000000)throw Error('Ni posnetka');
const bytes=await result.arrayBuffer();if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
const job=snap.jobs.find(j=>j.source==='IščiDelo'&&
  /^https:\/\/iscidelo\.com\/delovna-mesta\/[^/?#]+\/?$/.test(j.url||''));
if(!job)throw Error('Manjka IščiDelo kandidat');
const r=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(18000),
 headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
if(r.status!==200){console.log('ISCIDELO JOB '+JSON.stringify({status:r.status}));process.exit(0);}
const html=await r.text();if(html.length>1800000)throw Error('Prevelika javna stran');
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
const n=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,' ').trim().toLowerCase();
const h1=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
const canonical=html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
const ld=[];
for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
 try{const o=JSON.parse(m[1]);for(const x of Array.isArray(o)?o:o?.['@graph']||[o])if(x&&typeof x==='object')
  ld.push({type:x['@type'],keys:Object.keys(x).slice(0,40),descriptionLength:String(x.description||'').length});}catch{}
}
const classes=[...new Set([...html.matchAll(/class=["']([^"']{3,110})["']/gi)].map(m=>m[1])
 .filter(x=>/job|detail|description|offer|require|benefit|vacancy|position|article|content/i.test(x)))].slice(0,36);
const heads=[...html.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)]
 .map(m=>clean(m[1]).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'').slice(0,90)).slice(0,22);
console.log('ISCIDELO JOB '+JSON.stringify({status:200,htmlSize:html.length,titleMatch:n(h1)===n(job.title),
  h1:h1.slice(0,120),canonicalMatches:canonical?.replace(/\/$/,'')===job.url.replace(/\/$/,''),
  ld,classes,headings:heads}));
