import assert from 'node:assert/strict';
import {
  LINKEDIN_SOURCE, parseDelovnaMestaSitemap, parseLinkedinPosting, getLinkedinViaDelovnaMesta,
} from '../source/linkedin-via-delovnamesta.js';

const itemOne = 'https://delovnamesta.si/zaposlitev/inzenir-ljubljana-a1b2c3';
const itemTwo = 'https://delovnamesta.si/zaposlitev/serviser-celje-b2c3d4';
const sitemap = `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${itemOne}</loc><lastmod>2026-11-26</lastmod></url>
<url><loc>${itemTwo}</loc><lastmod>2026-11-25</lastmod></url>
<url><loc>https://delovnamesta.si/zaposlitev/strokovni-delavec-rh99925</loc><lastmod>2026-11-26</lastmod></url>
</urlset>`;
const linkedIn = {
  '@context': 'https://schema.org', '@type': 'JobPosting',
  title: 'Inženir programske opreme',
  hiringOrganization: { name: 'Primer d.o.o.' },
  url: 'https://si.linkedin.com/jobs/view/inzenir-primer-4494999236',
  jobLocation: { address: { addressLocality: 'Ljubljana', addressCountry: 'SI' } },
  datePosted: '2026-11-26', validThrough: '2026-12-10', employmentType: ['FULL_TIME'],
  description: '<p>Razvoj aplikacij in testiranje.</p><p>Kontakt: kadri@example.com</p>',
};
const otherPortal = { ...linkedIn, url: 'https://www.kariera.si/sl/delovno-mesto/xyz' };
const posting = value => `<html><script type="application/ld+json">${JSON.stringify(value)}</script></html>`;

assert.deepEqual(parseDelovnaMestaSitemap(sitemap).map(job => job.url), [itemOne, itemTwo]);
const parsed = parseLinkedinPosting(posting(linkedIn), itemOne, '2026-11-26');
assert.equal(parsed.id, 'linkedin:4494999236');
assert.equal(parsed.source, LINKEDIN_SOURCE);
assert.equal(parsed.location, 'Ljubljana');
assert.equal(parsed.deadline, '2026-12-10');
assert.equal(parsed.date, '2026-11-26');
assert.ok(parsed.description.includes('Razvoj aplikacij'));
assert.ok(!parsed.description.includes('kadri@example.com'));
assert.equal(parsed.viaUrl, itemOne);
assert.equal(parseLinkedinPosting(posting(otherPortal), itemTwo), null);
assert.equal(parseLinkedinPosting(posting({ ...linkedIn, validThrough: '2026-11-01' }), itemOne, '2026-11-26'), null);
assert.equal(parseLinkedinPosting(posting({ ...linkedIn, jobLocation: { address: { addressCountry: 'DE' } } }), itemOne), null);
assert.equal(parseLinkedinPosting(posting({ ...linkedIn, url: 'http://si.linkedin.com/jobs/view/4494999236' }), itemOne), null);
assert.equal(parseLinkedinPosting(posting({ ...linkedIn, url: 'https://evil.example/jobs/view/4494999236' }), itemOne), null);


const withoutCity = parseLinkedinPosting(posting({ ...linkedIn,
  jobLocation: { address: { addressCountry: 'SI' } } }), itemOne, '2026-11-26');
assert.equal(withoutCity.location, 'Slovenija (kraj ni naveden)');
const remoteOnly = parseLinkedinPosting(posting({ ...linkedIn,
  jobLocation: null, jobLocationType: 'TELECOMMUTE',
  applicantLocationRequirements: { address: { addressCountry: 'SI' } },
}), itemOne, '2026-11-26');
assert.equal(remoteOnly.location, 'Delo na daljavo (Slovenija)');
const eligibleOnly = parseLinkedinPosting(posting({ ...linkedIn,
  jobLocation: null, jobLocationType: undefined,
  applicantLocationRequirements: { address: { addressCountry: 'SI' } },
}), itemOne, '2026-11-26');
assert.equal(eligibleOnly.location, '', 'Iz upravičenosti do prijave ne sklepaj na kraj dela');
assert.equal(parseLinkedinPosting(posting({ ...linkedIn,
  jobLocation: { address: { addressCountry: 'DE' } },
  applicantLocationRequirements: null,
}), itemOne, '2026-11-26'), null, 'Tujih del brez slovenske lokacije ne dodajaj');

const requested = [];
const fetchText = async url => {
  requested.push(url);
  return url.endsWith('.xml') ? sitemap : url === itemOne ? posting(linkedIn) : posting(otherPortal);
};
const first = await getLinkedinViaDelovnaMesta({ previous: [], previousState: {}, maxScan: 1, fetchText, now: '2026-12-01' });
assert.equal(first.jobs.length, 1);
assert.equal(first.progress.checked, 1);
assert.equal(first.progress.total, 2);
assert.equal(first.progress.pending, 1);
assert.deepEqual(requested, ['https://delovnamesta.si/sitemap.xml', itemOne]);

requested.length = 0;
const second = await getLinkedinViaDelovnaMesta({
  previous: first.jobs, previousState: first.state, maxScan: 1, fetchText, now: '2026-12-01',
});
assert.equal(second.jobs.length, 1);
assert.equal(second.progress.checked, 2);
assert.equal(second.progress.pending, 0);
assert.deepEqual(requested, ['https://delovnamesta.si/sitemap.xml', itemTwo]);

requested.length = 0;
const third = await getLinkedinViaDelovnaMesta({
  previous: second.jobs, previousState: second.state, maxScan: 1, fetchText, now: '2026-12-01',
});
assert.equal(third.jobs.length, 1);
assert.deepEqual(requested, ['https://delovnamesta.si/sitemap.xml']);

// Oglas lahko poteče, čeprav sitemap ne spremeni lastmod.
// Tak oglas ne sme ostati v naslednjem celotnem zajemu iz predpomnilnika.
requested.length = 0;
const afterDeadline = await getLinkedinViaDelovnaMesta({
  previous: third.jobs, previousState: third.state, maxScan: 1,
  fetchText, now: '2026-12-11',
});
assert.equal(afterDeadline.jobs.length, 0, 'Pretečenega LinkedIn oglasa ne ohranjaj v predpomnilniku');
assert.equal(afterDeadline.progress.expiredFromCache, 1);
assert.deepEqual(requested, ['https://delovnamesta.si/sitemap.xml'],
  'Preverjanje poteka roka ne zahteva novih strani portala');
await assert.rejects(getLinkedinViaDelovnaMesta({
  previous: [], previousState: {}, fetchText, now: '2026-not-a-date',
}), /neveljaven datum/);

// Oglasi iz predpomnilnika brez lokacije se omejeno in samo enkrat
// znova preberejo iz uradnega javnega JobPosting JSON-LD.
const noCityOld = { ...withoutCity, location: '' };
const smallSitemap = '<urlset><url><loc>' + itemOne +
  '</loc><lastmod>2026-11-26</lastmod></url></urlset>';
const locCalls = [];
const locFetch = async url => {
  locCalls.push(url);
  return url.endsWith('.xml') ? smallSitemap : posting({ ...linkedIn,
    jobLocation: { address: { addressCountry: 'SI' } },
  });
};
const locationFix = await getLinkedinViaDelovnaMesta({
  previous: [noCityOld], previousState: { [itemOne]: '2026-11-26' },
  maxScan: 1, fetchText: locFetch, now: '2026-12-01',
});
assert.equal(locationFix.jobs[0].location, 'Slovenija (kraj ni naveden)');
assert.equal(locationFix.progress.locationRechecked, 1);
assert.equal(locationFix.progress.locationResolved, 1);
assert.equal(locationFix.state.__locationRechecked[itemOne], '2026-11-26');
assert.deepEqual(locCalls, ['https://delovnamesta.si/sitemap.xml', itemOne]);
locCalls.length = 0;
const locationAgain = await getLinkedinViaDelovnaMesta({
  previous: locationFix.jobs, previousState: locationFix.state,
  maxScan: 1, fetchText: locFetch, now: '2026-12-01',
});
assert.equal(locationAgain.progress.locationRechecked, 0);
assert.deepEqual(locCalls, ['https://delovnamesta.si/sitemap.xml']);

// Samo dovoljeno območje prijave ni dokaz dejanskega kraja dela.
const eligibilityFetch = async url => url.endsWith('.xml') ? smallSitemap :
  posting({ ...linkedIn, jobLocation: null,
    applicantLocationRequirements: { address: { addressCountry: 'SI' } },
  });
const noGeo = await getLinkedinViaDelovnaMesta({
  previous: [noCityOld], previousState: { [itemOne]: '2026-11-26' },
  maxScan: 1, fetchText: eligibilityFetch, now: '2026-12-01',
});
assert.equal(noGeo.jobs[0].location, '',
  'Pravica do prijave iz Slovenije ni dokaz kraja opravljanja dela');
const noGeoAgain = await getLinkedinViaDelovnaMesta({
  previous: noGeo.jobs, previousState: noGeo.state,
  maxScan: 1, fetchText: eligibilityFetch, now: '2026-12-01',
});
assert.equal(noGeoAgain.progress.locationRechecked, 0);

const failureCalls = [];
const failureFetch = async url => {
  failureCalls.push(url);
  if (url.endsWith('.xml')) return smallSitemap;
  throw Error('Temporary 503');
};
const retryLater = await getLinkedinViaDelovnaMesta({
  previous: [noCityOld], previousState: { [itemOne]: '2026-11-26' },
  maxScan: 1, fetchText: failureFetch, now: '2026-12-01',
});
assert.equal(retryLater.jobs.length, 1);
assert.equal(retryLater.progress.locationFailed, 1);
assert.equal(retryLater.state.__locationRechecked, undefined);
const noBudget = await getLinkedinViaDelovnaMesta({
  previous: [noCityOld], previousState: { [itemOne]: '2026-11-26' },
  maxScan: 0, fetchText: failureFetch, now: '2026-12-01',
});
assert.equal(noBudget.progress.locationRechecked, 0);
assert.equal(failureCalls.length, 3,
  'Ničelna kvota ne sme povzročiti HTTP zahtevkov do posameznih oglasov');


// HTTP 429 ustavi naslednje skupine dodatnih zahtevkov; poročilo šteje
// dejansko začete, ne samo načrtovanih preverjanj.
const limitedUrls = Array.from({ length: 5 }, (_, i) =>
  'https://delovnamesta.si/zaposlitev/omejitev-' + String(100000 + i));
const limitedSitemap = '<urlset>' + limitedUrls.map(url =>
  '<url><loc>' + url + '</loc><lastmod>2026-11-26</lastmod></url>').join('') + '</urlset>';
const limitedOld = limitedUrls.map((viaUrl, i) => ({
  ...noCityOld, viaUrl, id: 'linkedin:' + String(4494999236 + i),
}));
const limitedChecked = Object.fromEntries(limitedUrls.map(url => [url, '2026-11-26']));
const limitedCalls = [];
const limitedLoc = await getLinkedinViaDelovnaMesta({
  previous: limitedOld, previousState: limitedChecked, maxScan: 8,
  now: '2026-12-01', fetchText: async url => {
    limitedCalls.push(url);
    if (url.endsWith('sitemap.xml')) return limitedSitemap;
    throw Error('HTTP 429: preveč zahtevkov');
  },
});
assert.equal(limitedLoc.progress.locationAttempted, 3);
assert.equal(limitedLoc.progress.locationFailed, 3);
assert.equal(limitedLoc.progress.locationRechecked, 0);
assert.equal(limitedLoc.progress.locationStoppedForThrottle, true);
assert.equal(limitedCalls.length, 4, 'Po prvi omejitvi ni novih zahtevkov');
assert.equal(limitedLoc.jobs.length, 5, 'Ob omejitvi obdrži že objavljene oglase');

console.log('LinkedIn prek DelovnaMesta.si: JSON-LD, izvirni URL, država, rok in predpomnilnik uspešni.');


// Več obstoječih oglasov brez kraja: največ 12 preverjanj iz skupne
// HTTP kvote, preostala stara mesta ostanejo brez ugibanja.
const repairUrls=Array.from({length:13},(_,i)=>
  'https://delovnamesta.si/zaposlitev/lokacija-' + String(100000+i));
const repairSitemap='<urlset>'+repairUrls.map(url=>
  '<url><loc>'+url+'</loc><lastmod>2026-11-26</lastmod></url>').join('')+'</urlset>';
const prior=repairUrls.map((viaUrl,i)=>({
  ...noCityOld,viaUrl,id:'linkedin:'+String(4494999236+i),
  deadline:'2026-12-10',location:'',
}));
const checkedUrls=Object.fromEntries(repairUrls.map(url=>[url,'2026-11-26']));
const repairCalls=[];
const repaired=await getLinkedinViaDelovnaMesta({
  previous:prior,previousState:checkedUrls,maxScan:20,now:'2026-12-01',
  fetchText:async url=>{
    repairCalls.push(url);
    if(url.endsWith('.xml'))return repairSitemap;
    const i=repairUrls.indexOf(url);
    if(i<0)throw Error('Neznan testni URL');
    return posting({...linkedIn,
      url:'https://si.linkedin.com/jobs/view/inzenir-primer-'+String(4494999236+i),
      jobLocation:{address:{addressLocality:'Ljubljana',addressCountry:'SI'}}});
  },
});
assert.equal(repaired.jobs.length,13);
assert.equal(repaired.progress.locationAttempted,12);
assert.equal(repaired.progress.locationResolved,12);
assert.equal(repaired.progress.locationMissing,1);
assert.equal(repairCalls.length,13,'En uradni sitemap in največ 12 posameznih oglasov');
assert.equal(Object.keys(repaired.state.__locationRechecked||{}).length,12);
