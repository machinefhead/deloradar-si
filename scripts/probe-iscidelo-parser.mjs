// Ena javna uradna podrobnost; po 403/429 ni novega poskusa.
import { parseIscideloDetails } from '../source/job-enrichment.js';
const resp=await fetch('https://machinefhead.github.io/deloradar-si/jobs.json',{
 headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok||Number(resp.headers.get('content-length')||0)>35000000)throw Error('Ni posnetka');
const bytes=await resp.arrayBuffer();if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
const job=snap.jobs.find(j=>j.source==='IščiDelo'&&
 /^https:\/\/iscidelo\.com\/delovna-mesta\/[^/?#]+\/?$/.test(j.url||''));
if(!job)throw Error('Ni veljavnega kandidata');
const res=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(18000),
 headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
if(res.status!==200)throw Error('IščiDelo HTTP '+res.status);
const html=await res.text();if(html.length>1800000)throw Error('Prevelik HTML');
const details=parseIscideloDetails(html,job);
console.log('ISCIDELO REAL PARSER',JSON.stringify({found:!!details,
 fields:Object.fromEntries(Object.entries(details||{}).map(([k,v])=>[k,String(v).length]))}));
if(!details?.description||details.description.length<100)throw Error('IščiDelo: ni opisa');
