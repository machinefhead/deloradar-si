// Največ dve javni strani, brez prijave, brez izvozov in brez ponovitev ob 403/429.
import { parseZaposlitevInfoListings, zaposlitevInfoTotalPages } from '../source/collector.js';
const origin='https://zaposlitev.info/prosta-delovna-mesta/';
for (const index of [1,2]) {
  const url=index===1?origin:origin+'page/2/';
  try {
    const response=await fetch(url,{signal:AbortSignal.timeout(18000),redirect:'manual',
      headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (personal job listing index)'}});
    if(response.status!==200) {
      console.log('ZAPOSLITEV PROBE',JSON.stringify({page:index,status:response.status,reason:'brez ponovitev'}));
      break;
    }
    const html=await response.text();
    if(html.length>3000000) throw Error('prevelik odgovor');
    const jobs=(()=>{try{return parseZaposlitevInfoListings(html)}catch(error){return {error:String(error?.message||error)}}})();
    const summary={page:index,status:response.status,bytes:html.length,
      contentType:response.headers.get('content-type'),
      totalPages:zaposlitevInfoTotalPages(html),
      jobList:/<div\s+class=["']wpjb-job-list\b/.test(html),
      customWpjb:/custom-wpjb-card/.test(html),
      jobs: Array.isArray(jobs)?jobs.length:null,
      parseError:Array.isArray(jobs)?null:jobs.error,
      anchorCount:[...html.matchAll(/href=["'](https:\/\/zaposlitev\.info\/delo\/[^"'?#]+)/gi)].length,
      htmlTitle:html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g,' ').slice(0,100)||'',
      classes:[...new Set([...html.matchAll(/class=["']([^"']*(?:wpjb|job-card|job-link)[^"']*)["']/gi)]
        .map(m=>m[1]).filter(x=>x.length<140))].slice(0,14)};
    console.log('ZAPOSLITEV PROBE',JSON.stringify(summary));
    if(index===1&&(summary.jobs===0||summary.jobs===null||summary.totalPages<2))break;
  }catch(error){console.log('ZAPOSLITEV PROBE',JSON.stringify({page:index,error:String(error.message||error).slice(0,150)}));break;}
}
