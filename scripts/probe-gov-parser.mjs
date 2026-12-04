// Ena javna uradna stran, brez prijave in ponovitev ob 403/429.
import { parseGovDetails } from '../source/job-enrichment.js';
const url='https://www.gov.si/zbirke/delovna-mesta/podsekretar-5303-sektor-za-gradnjo-vodne-infrastrukture/';
const job={source:'GOV.SI',url,title:'Podsekretar (5303), Sektor za gradnjo vodne infrastrukture'};
const response=await fetch(url,{headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'},
  signal:AbortSignal.timeout(16000),redirect:'manual'});
if(response.status!==200)throw Error('GOV.SI HTTP '+response.status);
const html=await response.text();if(html.length>1800000)throw Error('Prevelik odgovor GOV.SI');
const details=parseGovDetails(html,job);
const result={source:job.source,fields:Object.fromEntries(Object.entries(details||{})
  .map(([k,v])=>[k,String(v).length])),hasLocation:!!details?.location};
console.log('GOV REAL PARSER',JSON.stringify(result));
if(!details?.description||details.description.length<60||!details.location||
  !details.requirements||!details.responsibilities||!details.benefits)
 throw Error('GOV.SI: novi objavljeni opis ali kraj ni prepoznan');
