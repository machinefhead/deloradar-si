// Ena javna stran seznama in en neposreden oglas dm; brez obhajanja omejitev.
import { parseDmPage } from '../source/next-sources.js';
const LIST='https://www.dm-jobs.si/job-listing/';
const initial=await fetch(LIST,{signal:AbortSignal.timeout(16000),redirect:'manual',
  headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
if(initial.status!==200)throw Error('dm javni seznam HTTP '+initial.status);
const listing=await initial.text();if(listing.length>2000000)throw Error('Prevelik seznam dm');
const page=parseDmPage(listing);
const raw=listing.match(/<script\b[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
const nodes=JSON.parse(raw);
const record=nodes.find(x=>x&&typeof x==='object'&&!Array.isArray(x)&&
  Number.isInteger(x.jobId)&&Number.isInteger(x.title)&&Number.isInteger(x.jobInviteUrl));
console.log('DM LIST FIELDS',JSON.stringify({jobs:page.jobs.length,
  recordKeys:Object.keys(record||{}).slice(0,80),records:nodes.length}));
const job=page.jobs[0];
if(!job){console.log('DM DETAIL FIELDS',JSON.stringify({reason:'ni aktualnih objav'}));process.exit(0);}
const response=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(16000),
  headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
if(response.status!==200){console.log('DM DETAIL FIELDS',JSON.stringify({status:response.status,reason:'brez ponovitev'}));process.exit(0);}
const html=await response.text();if(html.length>1800000)throw Error('Prevelik javni odgovor');
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
const norm=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,' ').toLowerCase().trim();
const h1=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
const script=html.match(/<script\b[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
let detailNodes=[];try{detailNodes=JSON.parse(script||'[]')}catch{}
const attrs=[...new Set(detailNodes.flatMap(x=>x&&typeof x==='object'&&!Array.isArray(x)?
  Object.keys(x).filter(k=>/job|description|benefit|salary|employment|requirement|address|date|type|hours|apply/i.test(k)):[]))].slice(0,100);
const samples=detailNodes.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)&&
  Object.keys(x).some(k=>/jobDescription|jobText|jobLong|salary|jobBody|fullDescription/i.test(k))).slice(0,6)
 .map(x=>Object.fromEntries(Object.entries(x).filter(([k])=>/job|description|salary|employment|requirement|address|date|type|hours/i.test(k)).slice(0,22)
 .map(([k,v])=>[k,{type:typeof v,isReference:Number.isInteger(v),length:typeof detailNodes[v]==='string'?detailNodes[v].length:null}])));
const ld=[];
for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
 try{const o=JSON.parse(m[1]);for(const x of Array.isArray(o)?o:o?.['@graph']||[o])if(x&&typeof x==='object')ld.push({type:x['@type'],keys:Object.keys(x).slice(0,45)});}catch{}
}
const classes=[...new Set([...html.matchAll(/class=["']([^"']{3,110})["']/gi)].map(m=>m[1])
 .filter(x=>/job|detail|description|salary|offer|require|benefit|vacancy|position/i.test(x)))].slice(0,35);
console.log('DM DETAIL FIELDS',JSON.stringify({status:200,htmlChars:html.length,titleMatch:norm(h1)===norm(job.title),
  h1:h1.slice(0,120),ld,nuxtNodeCount:detailNodes.length,attrs,samples,classes}));
