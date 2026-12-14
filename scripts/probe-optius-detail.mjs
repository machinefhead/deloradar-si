import { parseOptiusDetails } from '../source/job-enrichment.js';
const snapshotUrl='https://machinefhead.github.io/deloradar-si/jobs.json';
const resp=await fetch(snapshotUrl,{headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok || Number(resp.headers.get('content-length')||0)>35000000)throw Error('Ni javnega posnetka');
const bytes=await resp.arrayBuffer();if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
const job=snap.jobs.find(j=>j.source==='Optius' && j.descriptionIsPartial && j.url?.startsWith('https://www.optius.com/'));
if(!job){console.log('OPTIUS STRUCTURE',JSON.stringify({status:'no-partial-listing',optiusJobs:snap.jobs.filter(j=>j.source==='Optius').length}));process.exit(0);}
let response;
try{response=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});}
catch(error){console.log('OPTIUS STRUCTURE',JSON.stringify({status:'network-error',message:String(error?.message||error).slice(0,180)}));process.exit(0);}
if(response.status!==200){console.log('OPTIUS STRUCTURE',JSON.stringify({status:response.status,contentType:response.headers.get('content-type')||'',detailUrlHost:new URL(job.url).host}));process.exit(0);}
const html=await response.text();if(html.length>1600000)throw Error('Prevelik javni odgovor');
const clean=t=>String(t||'').replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
const canonical=html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1]||'';
const h1=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
const normalize=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,' ').trim().toLowerCase();
const parsed=parseOptiusDetails(html,job);
console.log('OPTIUS STRUCTURE',JSON.stringify({status:response.status,contentType:response.headers.get('content-type')||'',htmlChars:html.length,canonicalMatches:canonical.replace(/\/$/,'')===job.url.replace(/\/$/,''),h1Matches:normalize(h1)===normalize(job.title),parsedAccepted:Boolean(parsed),parsedKeys:Object.keys(parsed||{}),descriptionChars:parsed?.description?.length||0,requirements:Boolean(parsed?.requirements),responsibilities:Boolean(parsed?.responsibilities),benefits:Boolean(parsed?.benefits),sectionsExpected:[...html.matchAll(/<h3\b[^>]*class=["'][^"']*\bsection-title\b[^"']*["']/gi)].length,headings:[...html.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)].map(m=>clean(m[1]).slice(0,80)).filter(Boolean).slice(0,24)}));
const labels=['Opis delovnega mesta','Pričakujemo','Ponujamo','Opis dela','Zahteve','Naloge','col-right','section-title'];
for(const label of labels){
 const idx=html.toLocaleLowerCase('sl').indexOf(label.toLocaleLowerCase('sl'));
 if(idx<0)continue;
 const segment=html.slice(Math.max(0,idx-800),idx+1300);
 const tags=[...segment.matchAll(/<\/?([a-z][a-z0-9-]*)\b([^>]*?)>/gi)].map(m=>({tag:m[1],cl:m[2].match(/\bclass=["']([^"']{1,160})["']/i)?.[1]||''})).filter(t=>t.cl||/^(h[1-6]|p|ul|li|article|section)$/i.test(t.tag)).slice(0,25);
 console.log('OPTIUS MARKER',JSON.stringify({label,idx,tags}));
}
