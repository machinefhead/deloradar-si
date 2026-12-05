import assert from 'node:assert/strict';
import { parseOptiusFeed } from '../source/collector.js';
import { enrichJobsProgressively, parseOptiusDetails } from '../source/job-enrichment.js';
const url='https://www.optius.com/iskalci/prosta-delovna-mesta/elektrotehnik-1/';
const title='Elektrotehnik (m/ž)';
const summary='Izvajanje vzdrževalnih del na električnih napravah in sistemih. '+
  'Sodelovanje pri odpravljanju napak in spremljanje kakovosti izvajanja del v podjetju.';
const rss='<rss><item><title>'+title+'</title><link>'+url+
  '</link><employer>Podjetje</employer><description>'+summary+
  '</description><pubDate>Fri, 04 Dec 2026 10:00:00 +0100</pubDate></item></rss>';
const jobs=parseOptiusFeed(rss);
assert.equal(jobs.length,1);
assert.equal(jobs[0].summary,summary);
assert.equal(jobs[0].description,summary);
assert.equal(jobs[0].descriptionIsPartial,true,'RSS ni dokazano celoten opis');
assert.equal(jobs[0].descriptionOrigin,'Optius RSS');
assert.ok(!jobs[0].detailsFetchedAt,'RSS ne sme lažno označiti celotne podrobnosti kot preverjene');
assert.equal(jobs[0].descriptionOrigin,'Optius RSS');
const shortRss=parseOptiusFeed(rss.replace(summary,'Kratek povzetek'));
assert.equal(shortRss[0].description,undefined,'Prekratek fragment ostane samo povzetek');
assert.equal(shortRss[0].summary,'Kratek povzetek');
const now=Date.parse('2026-12-04T20:00:00Z');
let blocked=0;
const unavailable=await enrichJobsProgressively(jobs,[],{
 name:'Optius RSS test',limit:1,concurrency:1,now,
 getDetails:async()=>{blocked++;throw Error('HTTP 403')},
 parseDetails:parseOptiusDetails,
});
assert.equal(blocked,1);
assert.equal(unavailable[0].description,summary,'Ob 403 ostane izvirni javni RSS opis');
assert.equal(unavailable[0].descriptionIsPartial,true);
assert.deepEqual(unavailable.captureProgress,
  {attempted:1,updated:0,cached:0,failed:1,deferred:0,remaining:0,accessLimited:true},
  'Ob omejitvi Optius moramo beležiti zavrnjeni zahtevek brez lažno potrjenega opisa');
const page='<link rel="canonical" href="'+url+'"><h1>'+title+'</h1>'+
  '<div class="info-wrapper"><div class="info-cols"><div class="col-left">'+
  '<h3 class="section-title">Opis delovnega mesta</h3></div><div class="col-right">'+
  '<p>Celotni izvirni podroben opis dela, vključno s strokovnimi nalogami in odgovornostmi.</p>'+
  '</div></div></div>';
const complete=await enrichJobsProgressively(jobs,[],{
 name:'Optius RSS test',limit:1,concurrency:1,now,
 getDetails:async()=>page,parseDetails:parseOptiusDetails,
});
assert.match(complete[0].description,/Celotni izvirni podroben opis/);
assert.equal(complete[0].descriptionIsPartial,false);
assert.equal(complete[0].descriptionOrigin,'verified-detail-page');
assert.equal(complete.captureProgress.updated,1);
assert.equal(complete.captureProgress.accessLimited,false);
const cached=await enrichJobsProgressively(jobs,complete,{name:'Optius RSS cache test',limit:0,now:now+3600000,
 getDetails:async()=>{throw Error('brez novih zahtev')},parseDetails:parseOptiusDetails});
assert.equal(cached[0].descriptionIsPartial,false);
assert.equal(cached[0].descriptionOrigin,'verified-detail-page');
assert.match(cached[0].description,/Celotni izvirni podroben opis/);
console.log('Optius: izvirni RSS opis, oznaka delnega besedila, blokade in predpomnjene celotne podrobnosti OK');
