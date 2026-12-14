import assert from 'node:assert/strict';
import { collectWithRetry, mergeFullCapture, failureKind, failureDetail, auditSourceOverlap } from '../source/resilient-capture.js';
const sources = ['large','temporary','blocked','rate','missing','empty'].map(id=>({id,name:id,url:'https://example.org/'+id}));
const job = (source,id,url='https://example.org/'+id) => ({id,source,title:'Delovno mesto '+id,url});
const attempts = Object.fromEntries(sources.map(s=>[s.id,0]));
const order=[], waits=[];
const results=await collectWithRetry(sources,sources.map(s=>async()=>{
  const n=++attempts[s.id];order.push(s.id+':'+n);
  if(s.id==='temporary'&&n===1)throw Error('fetch failed');
  if(s.id==='blocked')throw Error('HTTP 403');
  if(s.id==='rate')throw Error('HTTP 429');
  if(s.id==='missing')throw Error('opis manjka');
  if(s.id==='empty')return [];
  return [job(s.id,s.id+'-new')];
}),{concurrency:2,wait:async ms=>waits.push(ms),log:()=>{},warn:()=>{}});
assert.deepEqual(attempts,{large:1,temporary:2,blocked:1,rate:1,missing:2,empty:1});
assert.ok(order.indexOf('temporary:2')>order.indexOf('empty:1'));
assert.deepEqual(waits,[3000,1500]);
assert.equal(failureKind(new Error('fetch failed',{cause:{status:403}})),'access-denied');
assert.equal(failureKind(new Error('Agado: zaščitni izziv namesto javnega seznama')),'access-denied',
  'Zaščitni odziv HTTP 200 ne sme sprožiti dodatnega ponovnega zajema');
const safeDetail = failureDetail(new Error(
  'HTTP 503 from https://example.org/api?token=private123 and mail@example.com',
  { cause: new Error('Bearer private-token') }));
assert.match(safeDetail,/HTTP 503/);
assert.match(safeDetail,/https:\/\/example\.org\/api/);
assert.doesNotMatch(safeDetail,/private123|private-token|mail@example\.com/);
const progress={attempted:1,updated:1,cached:0,failed:0,deferred:0,remaining:2,accessLimited:false};
Object.defineProperty(results[0].value,'captureProgress',{value:progress,enumerable:false});
const then='2026-11-27T01:02:27Z',now='2026-12-02T12:00:00Z';
const baseline={checkedAt:then,captureMode:'full',sources:sources.map(s=>({...s,status:'live',count:1})),jobs:sources.map(s=>job(s.id,s.id+'-old'))};
const merged=mergeFullCapture(sources,results,baseline,now);
assert.equal(merged.captureSummary.successful,3);
assert.equal(merged.captureSummary.failed,3);
assert.equal(merged.captureSummary.retried,2);
assert.equal(merged.captureSummary.recovered,1);
assert.equal(merged.captureSummary.freshJobs,2);
assert.equal(merged.captureSummary.retainedJobs,3);
assert.equal(merged.lastAllSourcesSuccessfulAt,then);
assert.equal(merged.lastFullCheckedAt,now);
assert.deepEqual(merged.jobs.map(j=>j.id).sort(),['blocked-old','large-new','missing-old','rate-old','temporary-new']);
assert.deepEqual(merged.sources[0].detailProgress,progress,
  'Zajemnik mora ohraniti dejanske števce posameznih podrobnosti vira');
assert.equal(merged.sources[1].detailProgress,null,
  'Viri brez podrobnega parserja ne smejo podedovati tujih statistik');
assert.equal(merged.sources[2].status,'stale');
assert.equal(merged.sources[2].lastSuccessAt,then);
assert.equal(merged.sources[2].captureStats.consecutiveFailures,1);
assert.equal(merged.sources[5].status,'live');
assert.equal(merged.sources[5].count,0);
assert.equal(merged.sources[5].captureStats.consecutiveEmpty,1);
const again=mergeFullCapture(sources,results,merged,now);
assert.equal(again.sources[2].captureStats.consecutiveFailures,2);
assert.equal(again.sources[1].captureStats.retries,2);
assert.throws(()=>mergeFullCapture(sources,results,{},now),/predhodnega posnetka/);
assert.throws(()=>mergeFullCapture(sources,results.map(()=>({status:'rejected',attempts:1})),baseline,now),/Noben svež/);
const recovered=mergeFullCapture(sources,sources.map(s=>({status:'fulfilled',value:[job(s.id,s.id+'-fresh')],attempts:1})),merged,now);
assert.equal(recovered.sources[2].captureStats.consecutiveFailures,0);
assert.equal(recovered.lastAllSourcesSuccessfulAt,now);
const audited=auditSourceOverlap([job('large','a','https://example.org/1'),job('temporary','b','https://example.org/1'),job('large','c'),job('empty','d')],sources);
assert.equal(audited[0].overlap,1);
assert.equal(audited[0].notProvenDuplicate,1);
const generic=auditSourceOverlap([job('large','a','https://example.org/list'),job('large','b','https://example.org/list'),job('temporary','c','https://example.org/list')],sources);
assert.equal(generic[0].overlap,0);
console.log('OK: neodvisni zajemi, končni retry, omejitve, ohranitev starih podatkov, prazen vir in audit.');
