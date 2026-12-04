import assert from 'node:assert/strict';
import { parseNoveDetails,parseAtamaDetails } from '../source/job-enrichment.js';
import { parseNoveJob,parseAtamaListings } from '../source/collector.js';
const noveUrl='https://novezaposlitve.si/razisci/delovna-mesta/elektricarji-in-monterji-m-z/';
const noveJob={source:'Nove zaposlitve',title:'Električarji in monterji (m/ž)',url:noveUrl};
const block=(type,body)=>'<div class="col-md-12 block-type-text block-field-'+type+'">'+
 '<div class="element content-block wp-editor-content"><div class="pf-head"><h5>Rubrika</h5></div>'+
 '<div class="pf-body">'+body+'</div></div></div>';
const info='<h1 class="case27-primary-text">'+noveJob.title+'</h1>'+
 block('job_description','<p>Vzdrževanje električnih naprav in priprava elektroinštalacij.</p><ul><li>Terensko delo</li></ul>')+
 block('pricakujemo','<p>Izkušnje na področju elektronike. kontakt@example.com</p>')+
 '<div class="other-listing"><p>Nepovezan drug oglas.</p></div>';
const n=parseNoveDetails(info,noveJob);
assert.match(n.description,/Vzdrževanje električnih naprav/);
assert.match(n.description,/Izkušnje na področju elektronike/);
assert.match(n.requirements,/Izkušnje na področju elektronike/);
assert.ok(!JSON.stringify(n).includes('kontakt@example.com'));
assert.ok(!JSON.stringify(n).includes('Nepovezan drug oglas'));
assert.equal(parseNoveDetails(info,{...noveJob,title:'Neujemajoč oglas'}),null);
const full=parseNoveJob(info,{id:'nove:test',url:noveUrl},Date.parse('2026-12-04'));
assert.match(full.description,/Terensko delo/);
assert.equal(full.source,'Nove zaposlitve');
const atamaUrl='https://atama.si/S2210/D28068/Vzdrzevalec';
const atamaJob={source:'Atama',title:'Vzdrževalec orodij (m/ž)',url:atamaUrl};
const row=(k,v)=>'<tr><td>'+k+':</td><td>'+v+'</td></tr>';
const atamaHtml='<div class="pos_zaposlitev"><h1>'+atamaJob.title+'</h1><table>'+
 row('Kraj dela','Jugovzhodna Slovenija')+
 row('Veljavnost oglasa','24.12.2026')+
 row('Področja dela','Proizvodnja, strojništvo')+
 row('O podjetju','Proizvodna družba zaposluje novega sodelavca.')+
 row('Delovno mesto','<ul><li>Preventivno vzdrževanje orodij.</li><li>Skladiščenje orodij.</li></ul>')+
 row('Pričakovana znanja in izkušnje','Tehnična izobrazba in dobro poznavanje strojev.')+
 row('Ponudba zajema','Redna zaposlitev in dodatno izobraževanje.')+
 row('Zahtevana izobrazba','IV. - srednja šola')+
 row('Delovne izkušnje','0–1 let')+
 row('Delovni čas','polni delovni čas')+
 row('Oblika zaposlitve','redno, nedoločen d. č.')+
 row('Kontakt','Ime Priimek, email@example.com, 031 111 222')+
 '</table></div><div><h2>Ostali oglasi</h2><p>Ne povezuj s tem oglasom.</p></div>';
const a=parseAtamaDetails(atamaHtml,atamaJob,Date.parse('2026-12-04'));
assert.equal(a.location,'Jugovzhodna Slovenija');
assert.equal(a.deadline,'2026-12-24');
assert.equal(parseAtamaDetails(atamaHtml.replace('24.12.2026','04.12.2026'),atamaJob).deadline,'2026-12-04',
 'Izvornega roka, ki se začne z 0, ne razlagamo kot telefon');
assert.equal(a.jobCategory,'Proizvodnja, strojništvo');
assert.equal(a.workHours,'polni delovni čas');
assert.equal(a.employmentType,'redno, nedoločen d. č.');
assert.equal(a.contractDuration,'Nedoločen čas');
assert.equal(a.education,'IV. - srednja šola');
assert.equal(a.experience,'0–1 let');
assert.match(a.responsibilities,/Skladiščenje orodij/);
assert.match(a.requirements,/Tehnična izobrazba/);
assert.match(a.benefits,/dodatno izobraževanje/);
assert.ok(!JSON.stringify(a).includes('email@example.com'));
assert.ok(!JSON.stringify(a).includes('Ne povezuj s tem oglasom'));
assert.equal(parseAtamaDetails(atamaHtml,{...atamaJob,title:'Nekaj drugega'}),null);
assert.equal(parseAtamaDetails(atamaHtml,{...atamaJob,url:'https://atama.si/nekaj-drugega'}),null);
console.log('Atama/Nove: preverjeni javni odseki, podatki, identiteta in odstranjeni kontakti OK');
