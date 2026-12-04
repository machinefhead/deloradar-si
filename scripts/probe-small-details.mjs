// Največ ena posamezna javna stran na vir; brez ponovitev ob zavrnitvah.
// Izpisujemo le strukturo vsebinskih razdelkov, ne osebnih podatkov.
const resp=await fetch('https://machinefhead.github.io/deloradar-si/jobs.json',{
  headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok || Number(resp.headers.get('content-length')||0)>35000000)throw Error('Posnetek ni na voljo');
const bytes=await resp.arrayBuffer();
if(bytes.byteLength>35000000)throw Error('Prevelik posnetek');
const snap=JSON.parse(new TextDecoder().decode(bytes));
if(!Array.isArray(snap.jobs)||snap.jobs.length<5000)throw Error('Posnetek ni veljaven');
const targets=[
 {name:'Nove zaposlitve',host:'novezaposlitve.si'},
 {name:'Atama',host:'atama.si'},
 // Agado je ob prvem poskusu prekoračil časovno omejitev; ne ponavljamo.

];
const clean=s=>String(s||'').replace(/<script\b[\s\S]*?<\/script>/gi,'').replace(/<[^>]*>/g,' ')
 .replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
const normalize=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,' ').trim().toLowerCase();
for(const target of targets){
 const entry=snap.jobs.find(job=>job.source===target.name&&(!job.description||!job.location)&&
  (()=>{try {const url=new URL(job.url);return url.protocol==='https:'&&url.host===target.host;}catch{return false}})());
 if(!entry){console.log('SMALL DETAIL',JSON.stringify({name:target.name,reason:'ni kandidata'}));continue;}
 try{
 const result=await fetch(entry.url,{headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (personal job listing index)'},
   redirect:'manual',signal:AbortSignal.timeout(14000)});
 if(result.status!==200){console.log('SMALL DETAIL',JSON.stringify({name:target.name,status:result.status}));continue;}
 const html=await result.text();if(html.length>1800000)throw Error('Prevelik odgovor');
 const h1=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
 const heads=[...html.matchAll(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/gi)]
   .map(m=>clean(m[1]).slice(0,100)).filter(Boolean).slice(0,18);
 const schemas=[];
 for(const raw of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{
   const json=JSON.parse(raw[1]);
   const nodes=Array.isArray(json)?json:json?.['@graph']||[json];
   schemas.push(...nodes.filter(x=>x&&typeof x==='object').map(x=>({
    type:x['@type'], keys:Object.keys(x).filter(k=>!k.startsWith('@')).slice(0,24)})));
  }catch{}
 }
 const contentClasses=[...new Set([...html.matchAll(/<(?:article|section|div)\b[^>]*class=["']([^"']{3,110})["'][^>]*>/gi)]
  .map(m=>m[1]).filter(x=>/job|detail|description|entry|content|offer|listing|vacancy|single|opis/i.test(x)))].slice(0,28);
 const markerRegions=target.name==='Nove zaposlitve'?['block-field-job_description','wp-editor-content','listing-tabs']:
  ['Naloge','Kraj dela','Podjetje','Delo obsega','Pričakujemo'];
 for(const label of markerRegions){
  const pos=html.toLocaleLowerCase('sl').indexOf(label.toLocaleLowerCase('sl'));
  if(pos<0)continue;
  const region=html.slice(Math.max(0,pos-220),pos+1100);
  const tags=[...region.matchAll(/<\/?(div|p|ul|li|span|b|strong|table|tr|td|h[1-6])\b[^>]*>/gi)].slice(0,20)
   .map(m=>({tag:m[1],cl:m[0].match(/class=["']([^"']{1,100})["']/i)?.[1]||''}));
  const context=clean(region).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'')
   .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g,'').slice(0,240);
  console.log('SMALL STRUCTURE',JSON.stringify({name:target.name,label,pos,tags,context}));
 }
 
 if(target.name==='Nove zaposlitve'){
  const sections=[...new Set([...html.matchAll(/block-field-([a-z0-9_-]+)/gi)].map(m=>m[1]))].slice(0,20);
  console.log('SMALL FIELDS',JSON.stringify({name:target.name,sections}));
 }
 if(target.name==='Atama'){
  const table=html.match(/<div\b[^>]*class=["']pos_zaposlitev["'][^>]*>([\s\S]*?)<\/table>/i)?.[1]||'';
  const rows=[...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].slice(0,18).map(m=>{
   const cells=[...m[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>clean(x[1])
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'')
    .replace(/(?:\+386|00386|0[1-7])(?:[\s./-]*\d){6,9}/g,'').slice(0,170));
   return {cellCount:cells.length,items:cells};
  });
  console.log('SMALL FIELDS',JSON.stringify({name:target.name,tableChars:table.length,rows}));
 }
  const labels=['Opis dela','Opis delovnega mesta','Opis zaposlitve','Naloge','Zahteve','Lokacija',
  'Kraj dela','Podjetje','Prijave do','O delovnem mestu','Opis nalog','Dejavnost','Plačilo'];
 const markers=labels.filter(label=>html.toLocaleLowerCase('sl').includes(label.toLocaleLowerCase('sl')));
 console.log('SMALL DETAIL',JSON.stringify({name:target.name,status:200,htmlChars:html.length,titleMatch:normalize(h1)===normalize(entry.title),
  firstHeading:h1.slice(0,130),headings:heads,contentClasses,schemas,markers,
  mainTags:[...html.matchAll(/<main\b[^>]*>/gi)].slice(0,3).map(x=>x[0].slice(0,140)),
  articleTags:[...html.matchAll(/<article\b[^>]*>/gi)].slice(0,3).map(x=>x[0].slice(0,140))}));
 }catch(error){console.log('SMALL DETAIL',JSON.stringify({name:target.name,error:String(error.message||error).slice(0,150)}));}
}
