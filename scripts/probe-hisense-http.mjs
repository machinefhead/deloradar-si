// En sam javni GET uradnega iskalnika Hisense/Gorenje.
// Samo tehnična diagnostika; brez prijave, obrazcev, brskalnika ali obhoda omejitev.
const home='https://career2.successfactors.eu/career?company=gorenjegos';
const response=await fetch(home,{
  redirect:'manual',signal:AbortSignal.timeout(20000),
  headers:{accept:'text/html','user-agent':'DeloRadar/0.1 (public job listing audit)'}
});
const contentType=response.headers.get('content-type')||'';
const redirect=response.headers.get('location')||'';
if(response.status!==200||redirect){
  console.log('HISENSE_HTTP_PROBE '+JSON.stringify({
    status:response.status,redirect:redirect.slice(0,200),available:false
  }));
  throw Error('Hisense: javna stran ni neposredno dosegljiva');
}
if(!contentType.toLowerCase().includes('text/html')||
    Number(response.headers.get('content-length')||0)>2000000){
  throw Error('Hisense: neveljaven oziroma prevelik HTML odgovor');
}
const html=await response.text();
if(Buffer.byteLength(html)>2000000)throw Error('Hisense: HTML presega 2 MB');
const patterns={
  jobReqId:(html.match(/jobReqId=/gi)||[]).length,
  jobId:(html.match(/jobId=/gi)||[]).length,
  careerNsJobListing:(html.match(/career_ns=job_listing/gi)||[]).length,
  jobPostings:(html.match(/JobPosting/gi)||[]).length,
  staticJobRows:(html.match(/<tr\b/gi)||[]).length,
  scriptTags:(html.match(/<script\b/gi)||[]).length,
};
const publicLinks=[...new Set([...html.matchAll(/href=["']([^"']*(?:jobReqId=|jobId=|job_listing)[^"']*)["']/gi)]
  .map(x=>x[1]).filter(x=>x.length<400))].slice(0,5);
const scriptPaths=[...new Set([...html.matchAll(/<script\b[^>]*src=["']([^"']+)["']/gi)]
  .map(x=>x[1]).filter(x=>x.length<250))].slice(0,12);
const formActions=[...new Set([...html.matchAll(/<form\b[^>]*action=["']([^"']+)["']/gi)]
  .map(x=>x[1]).filter(x=>x.length<250))].slice(0,8);
const probe={
  status:response.status,bytes:Buffer.byteLength(html),contentType,
  title:(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').trim().slice(0,140),
  ...patterns, publicLinks, scriptPaths, formActions,
  javascriptRequired:/JavaScript is turned off in your web browser/i.test(html),
  loginRequired:/Please login to view available jobs|Sign in to view jobs/i.test(html),
};
console.log('HISENSE_HTTP_PROBE '+JSON.stringify(probe));
if(!/Career|Gorenje|Hisense|SuccessFactors/i.test(probe.title+' '+html.slice(0,12000))){
  throw Error('Hisense: vrnjena HTML stran ni uradni razpisni portal');
}
