// Ena javna podrobna stran na vir; brez obhajanja blokad in brez spremembe posnetka.
const snapshotUrl = 'https://machinefhead.github.io/deloradar-si/jobs.json';
const resp = await fetch(snapshotUrl,{headers:{accept:'application/json'},signal:AbortSignal.timeout(20000)});
if(!resp.ok || Number(resp.headers.get('content-length')||0)>35000000)throw Error('Ni javnega posnetka');
const buf = await resp.arrayBuffer();
if(buf.byteLength>35000000)throw Error('Prevelik posnetek');
const snapshot=JSON.parse(new TextDecoder().decode(buf));
if(!Array.isArray(snapshot.jobs)||snapshot.jobs.length<100)throw Error('Posnetek ni popoln');
const targets=[
  ['GOV.SI','www.gov.si'],
  ['Mercator','www.mercatorgroup.si'],
  ['Kolektor','www.kolektor.com'],
  ['Rekruter','zaposlitev.rekruter.si'],
  ['Agado','www.agado.si'],
  ['Optius','www.optius.com'],
];
for(const [name,host] of targets) {
  const job=snapshot.jobs.find(j=>j.source===name && !String(j.description||'').trim() && (()=>{try {const u=new URL(j.url);return u.protocol==='https:'&&u.hostname===host;}catch{return false;}})());
  if(!job){console.log('DETAIL PROBE',JSON.stringify({name,reason:'ni ustreznega oglasa'}));continue;}
  try {
    const response=await fetch(job.url,{redirect:'manual',signal:AbortSignal.timeout(12000),
      headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (non-commercial job metadata index)'}});
    if(!response.ok){console.log('DETAIL PROBE',JSON.stringify({name,status:response.status,reason:'brez ponovitev'}));continue;}
    const html=await response.text();
    if(html.length>2000000)throw Error('Prevelik odgovor');
    const scripts=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    const ldTypes=[],postingKeys=[];
    for(const script of scripts) {
      try {
        const json=JSON.parse(script[1]);
        const values=Array.isArray(json)?json:Array.isArray(json['@graph'])?json['@graph']:[json];
        for(const node of values){const type=node?.['@type'];if(type){ldTypes.push(type);
          if(String(type).includes('JobPosting'))postingKeys.push(...Object.keys(node));}}
      }catch{}
    }
    const headings=[...html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi)]
      .map(x=>x[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,8);
    const main=html.match(/<main\b[^>]*>/i)?.[0] || '';
    const article=html.match(/<article\b[^>]*>/i)?.[0] || '';
    console.log('DETAIL PROBE',JSON.stringify({name,status:response.status,contentType:response.headers.get('content-type'),
      chars:html.length,ldTypes:ldTypes.slice(0,8),postingKeys:[...new Set(postingKeys)].sort(),headings,
      mainTag:main.slice(0,230),articleTag:article.slice(0,230),
      canonical:html.match(/<link[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)/i)?.[1]?.slice(0,180) || '',
      snippetPossible:/\b(?:Opis delovnega mesta|Delovne naloge|Zahtevana izobrazba|O delovnem mestu)\b/i.test(html)}));
  }catch(error){console.log('DETAIL PROBE',JSON.stringify({name,error:String(error.message||error).slice(0,140)}));}
  await new Promise(resolve=>setTimeout(resolve,250));
}
