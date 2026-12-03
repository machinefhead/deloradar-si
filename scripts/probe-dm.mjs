import { parseDmListings } from '../source/next-sources.js';
const response = await fetch('https://www.dm-jobs.si/job-listing/', { redirect: 'manual', signal: AbortSignal.timeout(16000), headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (non-commercial job metadata index)' } });
console.log('dm HTTP', response.status, response.headers.get('content-type'));
if (!response.ok) throw Error('dm HTTP ' + response.status);
const html = await response.text();
if (Buffer.byteLength(html) > 2000000) throw Error('dm: prevelik odgovor');
const raw = html.match(/<script\b[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
if (raw) {
  const nodes = JSON.parse(raw);
  if (Array.isArray(nodes)) {
    const summaries = nodes.filter(x => x && typeof x === 'object' && Number.isInteger(x.count) && Number.isInteger(x.jobs) && Array.isArray(nodes[x.jobs]));
    console.log('dm struktura', JSON.stringify(summaries.map(x => ({ count: nodes[x.count], references: nodes[x.jobs].length, itemKeys: Object.keys(nodes[nodes[x.jobs][0]] || {}), idType: typeof nodes[nodes[nodes[x.jobs][0]]?.jobId], urlType: typeof nodes[nodes[nodes[x.jobs][0]]?.jobInviteUrl] }))));
  }
}
try { console.log('dm veljavni oglasi', parseDmListings(html).length); }
catch (error) { console.log('dm parser', error.message); }
