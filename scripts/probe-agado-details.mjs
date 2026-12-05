// Omejena diagnostika – samo en javni oglas Agado, brez prijave in
// brez dodatnih zahtevkov ob 401/403/429. V CI nikoli ne izpisuj osebnih stikov.
const snapshotUrl='https://machinefhead.github.io/deloradar-si/jobs.json';
const resp=await fetch(snapshotUrl,{headers:{accept:'application/json','cache-control':'no-cache'},
 signal:AbortSignal.timeout(20000)});
if(!resp.ok||Number(resp.headers.get('content-length')||0)>35000000)
 throw Error('Agado probe: javni posnetek ni na voljo');
const bytes=await resp.arrayBuffer();
if(bytes.byteLength>35000000)throw Error('Agado probe: prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
const jobs=Array.isArray(snap.jobs)?snap.jobs:[];
const item=jobs.find(j=>j.id==='agado:253174'&&
 /^https:\/\/www\.agado\.si\/iskalci\/69\/vsa-prosta-delovna-mesta\/j\d{2,8}\/[a-z0-9-]+\/?$/i.test(j.url||'')) ||
 jobs.find(j=>j.source==='Agado'&&
 /^https:\/\/www\.agado\.si\/iskalci\/69\/vsa-prosta-delovna-mesta\/j\d{2,8}\/[a-z0-9-]+\/?$/i.test(j.url||''));
if(!item)throw Error('Agado probe: v posnetku ni potrjene javne povezave');
let r;
try {
 r=await fetch(item.url,{signal:AbortSignal.timeout(18000),redirect:'manual',
  headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
} catch(error) {
 // Diagnostika samo evidentira eno neuspešno povezavo, ne poskuša
 // obvoznih IP-jev, browser avtomatizacije ali ponavljanja 403.
 console.log('AGADO DETAIL PROBE '+JSON.stringify({networkError:String(error?.cause?.code||error?.message||error).slice(0,100),verified:false}));
 process.exit(0);
}
if(r.status!==200){
 console.log('AGADO DETAIL PROBE',JSON.stringify({status:r.status,redirect:r.headers.has('location')}));
 process.exit(0);
}
const html=await r.text();
if(html.length>1800000)throw Error('Agado probe: prevelik HTML');
const plain=s=>String(s||'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ')
 .replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
const clean=s=>plain(s).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'')
 .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g,'');
const h1=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]).slice(0,120);
const headers=[...html.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)]
 .map(m=>clean(m[1]).slice(0,75)).slice(0,25);
const classes=[...new Set([...html.matchAll(/class=["']([^"']{3,110})["']/gi)]
 .map(m=>m[1]).filter(x=>/job|content|detail|description|requirements|benefit|offer|article|description|body/i.test(x)))].slice(0,30);
const jsonld=[];
for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
 try{const data=JSON.parse(m[1]);const records=Array.isArray(data)?data:(Array.isArray(data?.['@graph'])?data['@graph']:[data]);
 for(const x of records.filter(v=>v&&typeof v==='object').slice(0,7))
  jsonld.push({type:x['@type'],fields:Object.keys(x).slice(0,24),descriptionLength:String(x.description||'').length});
 }catch{}
}
const canonical=html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
const textLength=clean(html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]).length;
console.log('AGADO DETAIL PROBE '+JSON.stringify({status:r.status,htmlLength:html.length,
 titleMatched:h1===clean(item.title).slice(0,120),title:h1,canonicalMatched:canonical?.replace(/\/$/,'')===item.url.replace(/\/$/,''),
 headers,classes,jsonld,articleTextLength:textLength}));
