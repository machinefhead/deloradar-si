// Največ en javni regionalni RSS, brez zahtevkov za blokirane podrobne strani.
import { parseOptiusFeed } from '../source/collector.js';
const url='https://www.optius.com/rss/?podrocje=&regija=8';
const response=await fetch(url,{headers:{accept:'application/rss+xml,application/xml',
 'user-agent':'DeloRadar/0.1 (personal job listing index)'},signal:AbortSignal.timeout(15000),redirect:'manual'});
if(response.status!==200)throw Error('Optius RSS HTTP '+response.status);
const xml=await response.text();
if(xml.length>3000000)throw Error('Prevelik RSS');
const items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
const jobs=parseOptiusFeed(xml);
const lengths=jobs.map(job=>String(job.summary||'').length);
const tags=[...new Set((items[0]?.[1]||'').match(/<([a-z][a-z0-9:_-]+)(?:\s|>)/gi)?.map(x=>x.slice(1).split(/[\s>]/)[0])||[])].slice(0,30);
const summaries=jobs.slice(0,5).map(j=>({size:String(j.summary||'').length, hasMarkup:/<\w/.test(j.summary||''),
 hasContact:/(?:@|\+386)/.test(j.summary||''), endsAbruptly:/\.\.\.|…$/.test(String(j.summary||'')),
 titleSize:j.title.length, companyProvided:!!j.company,
 deadlineProvided:!!j.deadline, locationProvided:!!j.location}));
console.log('OPTIUS RSS PROBE '+JSON.stringify({status:response.status,items:items.length,normalized:jobs.length,
 tags,summary:{min:Math.min(...lengths),max:Math.max(...lengths),
  zero:lengths.filter(x=>x===0).length,
  over150:lengths.filter(x=>x>=150).length,over500:lengths.filter(x=>x>=500).length},samples:summaries}));
