import { parseGovDetails,parseRekruterDetails,parseMercatorDetails,parseKolektorDetails } from '../source/job-enrichment.js';
const snapshotUrl='https://machinefhead.github.io/deloradar-si/jobs.json';
const resp=await fetch(snapshotUrl,{headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok || Number(resp.headers.get('content-length')||0)>35000000)throw Error('Ni javnega posnetka');
const bytes=await resp.arrayBuffer();if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
const targets=[['GOV.SI','www.gov.si'],['Rekruter','zaposlitev.rekruter.si'],['Mercator','www.mercatorgroup.si'],['Kolektor','www.kolektor.com']];
const clean=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
for(const [name,host] of targets){
 const job=snap.jobs.find(j=>j.source===name&&!j.description&&(()=>{try{const u=new URL(j.url);return u.protocol==='https:'&&u.hostname===host}catch{return false}})());
 if(!job){console.log('DETAIL COMPLETION',JSON.stringify({name,reason:'manjka primer'}));continue;}
 try{
 const response=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
 if(response.status!==200){console.log('DETAIL COMPLETION',JSON.stringify({name,status:response.status}));continue;}
 const html=await response.text();if(html.length>1900000)throw Error('Prevelik odgovor');
 const parsed=name==='GOV.SI'?parseGovDetails(html,job):name==='Rekruter'?parseRekruterDetails(html,job):name==='Mercator'?parseMercatorDetails(html,job):name==='Kolektor'?parseKolektorDetails(html,job):null;
 const article=html.match(/<article\b[^>]*class=["'][^"']*(?:content|newsDetail)[^"']*["'][^>]*>([\s\S]*?)<\/article>/i);
 const body=article?.[1]||'';
 const headings=[...body.matchAll(/<h[1-5]\b[^>]*>([\s\S]*?)<\/h[1-5]>/gi)].map(m=>clean(m[1]).slice(0,100)).filter(Boolean);
 const selectors=[...body.matchAll(/<(?:div|section|p)\b[^>]*class=["']([^"']+)["'][^>]*>/gi)].map(m=>m[1]).filter(Boolean);
 if(name==='Mercator'){
 const m=body.match(/<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i);
 const cut=body.split(/<(?:div|form)\\b[^>]*class=["'][^"']*\\bjob-form\\b/i)[0].replace(/<h1\\b[^>]*>[\\s\\S]*?<\\/h1>/i,'');
 console.log('MERCATOR WHY',JSON.stringify({title:job.title,heading:clean(m?.[1]),path:new URL(job.url).pathname,
   bodyLen:body.length,beforeFormLen:cut.length,beforeFormTextLen:clean(cut).length,
   formAt:body.indexOf('job-form'),articleStartTags:[...body.slice(0,500).matchAll(/<([a-z0-9]+)\\b[^>]*>/gi)].slice(0,12).map(x=>x[1])}));
 }
 const url=job.url;
 console.log('DETAIL COMPLETION',JSON.stringify({name,status:200,parserFields:parsed?Object.fromEntries(Object.entries(parsed).map(([k,v])=>[k,String(v).length])):[],
   hasArticle:!!article,articleLength:body.length,headings:headings.slice(0,25),classes:[...new Set(selectors)].slice(0,40),
   canonicalMatches:html.includes(url),mainLength:html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]?.length||0}));
 }catch(error){console.log('DETAIL COMPLETION',JSON.stringify({name,error:String(error.message||error).slice(0,120)}));}
 await new Promise(resolve=>setTimeout(resolve,300));
}
