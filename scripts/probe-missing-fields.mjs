// Največ dve javni podstrani. Izpis samo oznak objavljenih polj in tipov HTML.
const resp=await fetch('https://machinefhead.github.io/deloradar-si/jobs.json',{headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok || Number(resp.headers.get('content-length')||0)>35000000)throw Error('Ni javnega posnetka');
const bytes=await resp.arrayBuffer();if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
const targets=[
 {name:'Mjob (študentsko delo)',host:'www.mjob.si',field:'salary',
   markers:['Urna postavka','Plačilo','Neto','Bruto','€/h','EUR/uro','datum objave','Rok za prijavo','Trajanje']},
 {name:'Optius',host:'www.optius.com',field:'location',
   markers:['Kraj dela','Lokacija','Regija','Škofja Loka','work-location']},
];
const sanitize=s=>String(s||'').replace(/<script\b[\s\S]*?<\/script>/gi,'').replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ')
  .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'')
  .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g,'').replace(/\s+/g,' ').trim();
for(const target of targets){
 const job=snap.jobs.find(j=>j.source===target.name&&!j[target.field]&&(()=>{try{const u=new URL(j.url);return u.protocol==='https:'&&u.hostname===target.host}catch{return false}})());
 if(!job){console.log('FIELD PROBE',JSON.stringify({name:target.name,reason:'ni kandidata'}));continue;}
 try{
 const result=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
 if(result.status!==200){console.log('FIELD PROBE',JSON.stringify({name:target.name,status:result.status}));continue;}
 const html=await result.text();if(html.length>1500000)throw Error('Prevelik odgovor');
 const found=[];
 for(const marker of target.markers){const index=html.toLocaleLowerCase('sl').indexOf(marker.toLocaleLowerCase('sl'));if(index<0)continue;
 const segment=html.slice(Math.max(0,index-240),index+360);
 found.push({marker,index,nearText:sanitize(segment).slice(0,170),
   tags:[...segment.matchAll(/<\/?(?:span|p|div|strong|li|dt|dd)\b[^>]*>/gi)].slice(0,9).map(m=>m[0].match(/^<\/?([a-z0-9]+)/i)?.[1])});
 }
 console.log('FIELD PROBE',JSON.stringify({name:target.name,status:200,markers:found,chars:html.length}));
 }catch(error){console.log('FIELD PROBE',JSON.stringify({name:target.name,error:String(error.message||error).slice(0,100)}));}
}
