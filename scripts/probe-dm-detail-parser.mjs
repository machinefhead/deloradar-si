import { getDm,parseDmDetails } from '../source/next-sources.js';
const LIST='https://www.dm-jobs.si/job-listing/';
const fetchText=async url=>{
 const resp=await fetch(url,{headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'},
  signal:AbortSignal.timeout(16000),redirect:'manual'});
 if(resp.status!==200)throw Error('dm HTTP '+resp.status);
 const html=await resp.text();if(html.length>1800000)throw Error('dm prevelik odgovor');
 return html;
};
const jobs=await getDm({fetchText,now:Date.now(),pauseMs:0,previous:[],maxDetails:1});
const details=jobs.find(j=>j.detailsFetchedAt);
if(!details||!details.description||details.description.length<100)throw Error('dm: izvorni opis ni bil prepoznan');
console.log('DM REAL PARSER',JSON.stringify({numberOfJobs:jobs.length,
 fields:Object.fromEntries(Object.entries(details).filter(([k])=>['description','requirements','responsibilities','benefits','workHours','employmentType','date','skills'].includes(k))
  .map(([k,v])=>[k,String(v).length])),
 verifiedId:parseDmDetails!==undefined}));
