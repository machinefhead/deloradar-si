import assert from 'node:assert/strict';
import { parseDmDetails, parseDmPage } from '../source/next-sources.js';
const title='Prodajalec (m/ž) v Ljubljani - Gosposvetska';
const id='275118',url='https://www.dm-jobs.si/job/prodajalec/'+id+'/';
const refs=[];
const ref=v=>(refs.push(v),refs.length-1);
const record={jobId:ref(id),jobInviteUrl:ref(url),description:ref('<p>Opravljanje različnih prodajnih nalog.</p>'),
  workHours:ref('Polni delovni čas'),jobType:ref('Redna zaposlitev'),
  datePosted:ref('2026-12-01T10:00:00Z')};
ref(record);
const post={'@context':'https://schema.org','@type':'JobPosting',title,
 description:'<p>Prodaja in svetovanje kupcem v trgovini ter skrb za urejenost prodajnih polic, pravilno označevanje izdelkov in zagotavljanje kakovostne uporabniške izkušnje. Kontakt: oseba@example.com.</p>',
 identifier:{'@type':'PropertyValue',value:id},datePosted:'2026-12-01T10:00:00Z',
 employmentType:'FULL_TIME',validThrough:'2026-12-20T22:59:59Z',jobLocation:{address:{addressLocality:'Ljubljana',addressCountry:'SI'}}};
const html='<h1>'+title+'</h1><script id="__NUXT_DATA__">'+JSON.stringify(refs)+'</script>'+
 '<script type="application/ld+json">'+JSON.stringify(post)+'</script>'+
 '<div class="job-detail-description">'+
 '<div class="job-detail-description-content tasks font-copy-medium"><ul><li>Svetovanje kupcem.</li></ul></div>'+
 '<div class="job-detail-description-content profile font-copy-medium"><p>Poznavanje prodaje.</p></div>'+
 '<div class="job-detail-description-content benefits font-copy-medium"><p>Stabilno delovno okolje.</p></div></div>';
const job={source:'dm Slovenija',id:'dm:'+id,title,url,location:'Ljubljana',deadline:'2026-12-20'};
const d=parseDmDetails(html,job,Date.parse('2026-12-04'));
assert.match(d.description,/Prodaja in svetovanje/);
assert.match(d.responsibilities,/Svetovanje kupcem/);
assert.equal(d.requirements,'Poznavanje prodaje.');
assert.equal(d.benefits,'Stabilno delovno okolje.');
assert.equal(d.workHours,'Polni delovni čas');
assert.equal(d.employmentType,'FULL_TIME');
assert.equal(d.date,'2026-12-01T10:00:00.000Z');
assert.ok(!JSON.stringify(d).includes('oseba@example.com'));
assert.equal(parseDmDetails(html,{...job,title:'Drug oglas'}),null);
assert.equal(parseDmDetails(html,{...job,id:'dm:123456'}),null);
assert.equal(parseDmDetails(html,{...job,url:'https://evil.example/job/275118'}),null);
assert.equal(parseDmDetails(html.replace('"value":"275118"','"value":"275119"'),job),null);
assert.equal(parseDmDetails(html.replace('2026-12-20T22:59:59Z','2026-11-20T22:59:59Z'),job,Date.parse('2026-12-04')),null,
 'Potekli razpis ne sme podedovati starega opisa');
console.log('dm: preverjeni ID/URL/naslov, opis, naloge, zahteve, ugodnosti in izključitev kontaktov OK');
