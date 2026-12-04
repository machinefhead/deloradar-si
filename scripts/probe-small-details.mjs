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
 {name:'Agado',host:'www.agado.si'},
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
 const labels=['Opis dela','Opis delovnega mesta','Opis zaposlitve','Naloge','Zahteve','Lokacija',
  'Kraj dela','Podjetje','Prijave do','O delovnem mestu','Opis nalog','Dejavnost','Plačilo'];
 const markers=labels.filter(label=>html.toLocaleLowerCase('sl').includes(label.toLocaleLowerCase('sl')));
 console.log('SMALL DETAIL',JSON.stringify({name:target.name,status:200,htmlChars:html.length,titleMatch:normalize(h1)===normalize(entry.title),
  firstHeading:h1.slice(0,130),headings:heads,contentClasses,schemas,markers,
  mainTags:[...html.matchAll(/<main\b[^>]*>/gi)].slice(0,3).map(x=>x[0].slice(0,140)),
  articleTags:[...html.matchAll(/<article\b[^>]*>/gi)].slice(0,3).map(x=>x[0].slice(0,140))}));
 }catch(error){console.log('SMALL DETAIL',JSON.stringify({name:target.name,error:String(error.message||error).slice(0,150)}));}
}
