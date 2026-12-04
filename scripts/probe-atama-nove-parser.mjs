import { parseNoveDetails,parseAtamaDetails } from '../source/job-enrichment.js';
const resp=await fetch('https://machinefhead.github.io/deloradar-si/jobs.json',{
 headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok || Number(resp.headers.get('content-length')||0)>35000000)throw Error('Ni posnetka');
const bytes=await resp.arrayBuffer();if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snapshot=JSON.parse(new TextDecoder().decode(bytes));
for(const [source,host,parser] of [
 ['Nove zaposlitve','novezaposlitve.si',parseNoveDetails],
 ['Atama','atama.si',parseAtamaDetails],
]){
 const job=snapshot.jobs.find(j=>j.source===source && !j.description && (()=>{try{
 const u=new URL(j.url);return u.protocol==='https:'&&u.host===host;}catch{return false}})());
 if(!job)throw Error('Manjka kandidat za '+source);
 const result=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(15000),
  headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (personal job listing index)'}});
 if(result.status!==200)throw Error(source+' HTTP '+result.status);
 const html=await result.text();if(html.length>1800000)throw Error(source+' prevelik odgovor');
 const details=parser(html,job);
 const fields=Object.fromEntries(Object.entries(details||{}).map(([k,v])=>[k,String(v).length]));
 console.log('ACTUAL DETAIL VERIFIED '+JSON.stringify({source,fields}));
 if(!details?.description||details.description.length<60)throw Error(source+': dejanski opis ni bil prepoznan');
}
