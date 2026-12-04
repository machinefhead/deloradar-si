import assert from 'node:assert/strict';
import { parseIscideloDetails,enrichJobsProgressively } from '../source/job-enrichment.js';
const url='https://iscidelo.com/delovna-mesta/samostojni-skladiscnik';
const job={source:'IščiDelo',id:'iscidelo:samostojni-skladiscnik',
  title:'SAMOSTOJNI SKLADIŠČNIK',url,company:'HRM rešitve',location:'Celje',deadline:''};
const data={'@context':'https://schema.org','@type':'JobPosting',title:job.title,
 description:'<p>Komisioniranje, skladiščenje in prevzem blaga ter organiziranje logistike in priprava zalog. '+ 
  'Redno spremljanje stanja v skladišču in sodelovanje pri inventurah. Oglas oseba@example.com.</p>',
 datePosted:'2026-12-01T10:00:00Z',validThrough:'2026-12-24T23:59:59Z',
 hiringOrganization:{name:'HRM rešitve, d.o.o.'},
 jobLocation:[{address:{addressLocality:'Celje',addressCountry:'SI'}},
 {address:{addressLocality:'Ptuj',addressCountry:'SI'}},
 {address:{addressLocality:'Graz',addressCountry:'AT'}}],
 employmentType:'FULL_TIME'};
const section=(heading,content)=>'<div class="legacy-job-section rp-jd-section"><h2>'+
 heading+'</h2><div class="legacy-job-copy rp-jd-rich">'+content+'</div></div>';
const html='<link rel="canonical" href="'+url+'"><h1>'+job.title+'</h1>'+
 '<script type="application/ld+json">'+JSON.stringify(data)+'</script>'+
 '<div class="legacy-job-content">'+
 section('O delovnem mestu','<p>Aktivno delo v skladišču.</p>')+
 section('Tvoje naloge','<p>Vodenje zalog in komisioniranje blaga.</p>')+
 section('Naša pričakovanja','<p>Zaželene izkušnje pri delu v skladišču.</p>')+
 section('Naša ponudba','<p>Stabilno delovno okolje in možnost dodatnega izobraževanja.</p>')+
 section('Ugodnosti v podjetju','<p>Organizirana malica.</p>')+
 section('Plača in pogoji','<p>Napredovanje po dogovoru.</p>')+
 '</div><div class="legacy-similar-jobs"><h2>Drugi oglasi</h2>Oglas drugega podjetja.</div>';
const d=parseIscideloDetails(html,job,Date.parse('2026-12-04'));
assert.match(d.description,/Komisioniranje/);
assert.match(d.responsibilities,/Vodenje zalog/);
assert.match(d.requirements,/Zaželene izkušnje/);
assert.match(d.benefits,/Organizirana malica/);
assert.match(d.incentives,/Napredovanje/);
assert.equal(d.company,'HRM rešitve, d.o.o.');
assert.equal(d.location,'Celje, Ptuj');
assert.deepEqual(d.locations,['Celje','Ptuj']);
assert.equal(d.employmentType,'FULL_TIME');
assert.equal(d.date,'2026-12-01T10:00:00.000Z');
assert.equal(d.deadline,'2026-12-24');
assert.ok(!JSON.stringify(d).includes('oseba@example.com'));
assert.ok(!JSON.stringify(d).includes('Oglas drugega podjetja'));
assert.equal(parseIscideloDetails(html,{...job,title:'Drug oglas'}),null);
assert.equal(parseIscideloDetails(html,{...job,url:'https://evil.example/a'}),null);
assert.equal(parseIscideloDetails(html.replace('2026-12-24','2026-11-24'),job,Date.parse('2026-12-04')),null);
let called=0;
const first=await enrichJobsProgressively([job],[],{name:'IščiDelo test',limit:1,concurrency:1,
 now:Date.parse('2026-12-04'),getDetails:async()=>{called++;return html},parseDetails:parseIscideloDetails});
assert.equal(first[0].date,'2026-12-01T10:00:00.000Z');
const second=await enrichJobsProgressively([job],first,{name:'IščiDelo cache test',limit:0,
 now:Date.parse('2026-12-04T11:00:00Z'),getDetails:async()=>{called++;throw Error('ponovitev')},
 parseDetails:parseIscideloDetails});
assert.equal(called,1);
assert.equal(second[0].date,'2026-12-01T10:00:00.000Z');
assert.match(second[0].description,/Komisioniranje/);
const newer=await enrichJobsProgressively([{...job,date:'2026-12-03T08:00:00Z',deadline:'2026-12-26'}],
 first,{name:'IščiDelo fresh test',limit:0,now:Date.parse('2026-12-04T11:00:00Z'),
 getDetails:async()=>{throw Error('nenačrtovano')},parseDetails:parseIscideloDetails});
assert.equal(newer[0].date,'2026-12-03T08:00:00Z');
assert.equal(newer[0].deadline,'2026-12-26');
console.log('IščiDelo: neposreden JobPosting, več mest, opisi, predpomnilnik in stiki OK');
