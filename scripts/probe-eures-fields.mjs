// En sam iskalni odgovor in največ ena uradna EURES podrobnost, brez posnetka in kontakta oseb.
import { euresSourceHint } from '../source/eures-source.js';
const BASE='https://europa.eu/eures/api/jv-searchengine/public';
async function json(url, options = {}) {
 const resp=await fetch(url,{signal:AbortSignal.timeout(25000),...options});
 if(!resp.ok)throw Error('EURES HTTP '+resp.status);
 if(!(resp.headers.get('content-type')||'').includes('json'))throw Error('EURES: neveljaven tip odgovora');
 if(Number(resp.headers.get('content-length')||0)>1000000)throw Error('EURES: prevelik odgovor');
 const text=await resp.text();if(text.length>1000000)throw Error('EURES: predolg odgovor');
 return JSON.parse(text);
}
const search = await json(BASE+'/jv-search/search',{
 method:'POST', headers:{accept:'application/json','content-type':'application/json'},
 body:JSON.stringify({page:1,resultsPerPage:50,sortSearch:'MOST_RECENT',keywords:[],locationCodes:['si'],
 occupationUris:[],skillUris:[],requiredExperienceCodes:[],positionScheduleCodes:[],sectorCodes:[],
 educationAndQualificationLevelCodes:[],positionOfferingCodes:[],euresFlagCodes:[],
 otherBenefitsCodes:[],requiredLanguages:[],requestLanguage:'sl'})
});
if(!Array.isArray(search.jvs))throw Error('EURES: ni rezultatov iskanja');
const hit=search.jvs.find(x=>x?.id&&euresSourceHint(x.id)!=='14');
if(!hit){console.log('EURES FIELD PROBE',JSON.stringify({searched:search.jvs.length,nonZrszFound:false}));process.exit(0);}
const detail=await json(BASE+'/jv/id/'+encodeURIComponent(hit.id)+'?requestLang=sl',{headers:{accept:'application/json'}});
if(detail.id!==hit.id)throw Error('EURES: neujemajoč ID');
const profile=detail.jvProfiles?.sl||Object.values(detail.jvProfiles||{})[0]||{};
const fields={searched:search.jvs.length,nonZrszFound:true,source:detail.source,
 detailKeys:Object.keys(detail).sort(),profileKeys:Object.keys(profile).sort(),
 employerKeys:Object.keys(profile.employer||{}).sort(),
 locationKeys:Object.keys(profile.locations?.[0]||{}).sort(),
 contains: Object.fromEntries(['salary','remuneration','contractType','employmentType','education','experience','workHours','positionSchedule','skills','benefits','languages','lastApplicationDate','description'].map(name=>[name, profile[name]!==undefined]))};
console.log('EURES FIELD PROBE',JSON.stringify(fields));

const selected = ['employmentPeriod','numberOfPosts','offeredRemunerationPackage',
 'positionScheduleCodes','positionOfferingCode','requiredExperiences',
 'requiredQualificationLevelCode','requiredSkills','workingLanguageCodes',
 'positionLanguages','requiredDrivingLicenses','immediateStartIndicator'];
const structural = value => {
 if (value === undefined || value === null) return {kind:'missing'};
 if (Array.isArray(value)) return {kind:'array',count:value.length,
   firstValue:typeof value[0]==='string'?String(value[0]).slice(0,90):undefined,
   firstKeys:value[0]&&typeof value[0]==='object'?Object.keys(value[0]).slice(0,15):[]};
 if (typeof value === 'object')return {kind:'object',keys:Object.keys(value).slice(0,25),
   nested:Object.fromEntries(Object.entries(value).slice(0,8).map(([k,v])=>[k,
     v&&typeof v==='object'?Object.keys(v).slice(0,12):typeof v]))};
 return {kind:typeof value,value:typeof value==='number'?value:typeof value==='boolean'?value:String(value).slice(0,90)};
};
console.log('EURES FIELD SHAPES',JSON.stringify(Object.fromEntries(selected.map(k=>[k,structural(profile[k])]))));
const packagePay=profile.offeredRemunerationPackage||{};
const salary=Array.isArray(packagePay.salaries)?packagePay.salaries[0]||{}:{};
const benefits=Array.isArray(packagePay.benefitsSummaries)?packagePay.benefitsSummaries[0]||{}:{};
const describe = obj => Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,
  v&&typeof v==='object'?{type:Array.isArray(v)?'array':'object',keys:Object.keys(v).slice(0,20)}:
  {type:typeof v, length:typeof v==='string'?v.length:undefined}]));
console.log('EURES PAY SHAPES',JSON.stringify({salary:describe(salary),benefits:describe(benefits),
  employerWebsitePresent:Boolean(profile.employer?.website),
  employmentPeriod:profile.employmentPeriod ? {
    startDate:typeof profile.employmentPeriod.startDate,
    endDate:typeof profile.employmentPeriod.endDate,
    startDateText:typeof profile.employmentPeriod.startDateText,
    endDateText:typeof profile.employmentPeriod.endDateText,
    periodDescription:typeof profile.employmentPeriod.periodDescription,
  }:null}));


