// Do dva uradna javna oglasa GOV.SI: en brez opisa, eden z že
// preverjenim opisom. Ne snemaj celotnega besedila ali osebnih kontaktov.
import { parseGovDetails } from '../source/job-enrichment.js';
const snapshotUrl='https://machinefhead.github.io/deloradar-si/jobs.json';
const resp=await fetch(snapshotUrl,{headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok||Number(resp.headers.get('content-length')||0)>35000000)throw Error('GOV probe: posnetek ni na voljo');
const bytes=await resp.arrayBuffer();if(bytes.byteLength>35000000)throw Error('GOV probe: prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
if(!Array.isArray(snap.jobs))throw Error('GOV probe: ni oglasov');
const gov=snap.jobs.filter(j=>j.source==='GOV.SI'&&/^https:\/\/www\.gov\.si\/zbirke\/delovna-mesta\/[^/?#]+\/?$/.test(j.url||''));
const choices=[gov.find(j=>!j.description),gov.find(j=>!!j.description)].filter(Boolean);
const strip=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
for(const job of choices){
 const response=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(18000),
  headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
 if(response.status!==200){console.log('GOV PROBE '+JSON.stringify({hadDescription:!!job.description,status:response.status}));continue;}
 const html=await response.text();if(html.length>2500000)throw Error('GOV probe: prevelik HTML');
 const canonical=html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
 const articles=[...html.matchAll(/<article\b([^>]*)>/gi)].map(m=>m[1].slice(0,200)).slice(0,10);
 const titles=[...html.matchAll(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/gi)]
  .map(m=>strip(m[1]).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'').slice(0,90)).slice(0,25);
 const classes=[...new Set([...html.matchAll(/class=["']([^"']{3,110})["']/gi)].map(m=>m[1])
  .filter(x=>/employment|content|page|article|description|job|detail|metadata|table/i.test(x)))].slice(0,35);
 const meta=[...html.matchAll(/<(?:dt|th|strong)\b[^>]*>([\s\S]*?)<\/(?:dt|th|strong)>/gi)]
  .map(m=>strip(m[1])).filter(x=>x.length<80&&/kraj|lokacija|delo|oprav|zahtev|opis|organ|področ|razpis|delov/i.test(x)).slice(0,25);

 const locationIndex=html.indexOf('Kraj opravljanja dela');
 const locationSnippet=locationIndex>=0?html.slice(Math.max(0,locationIndex-260),locationIndex+420)
   .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'')
   .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g,'').slice(0,680):'';
 console.log('GOV LOCATION STRUCTURE '+JSON.stringify({hadDescription:!!job.description,
   locationFound:locationIndex>=0,markup:locationSnippet}));
 const extracted=parseGovDetails(html,job);
 console.log('GOV PROBE '+JSON.stringify({hadDescription:!!job.description,status:200,htmlSize:html.length,
  canonicalMatches:canonical?.replace(/\/$/,'')===job.url.replace(/\/$/,''),articles,headings:titles,
  classes,meta,fields:Object.fromEntries(Object.entries(extracted||{}).map(([k,v])=>[k,String(v).length]))}));
}
