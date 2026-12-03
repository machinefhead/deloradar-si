import { getDm } from '../source/next-sources.js';
const jobs = await getDm();
console.log('dm: uspešno preverjene vse strani, veljavni oglasi', jobs.length);
