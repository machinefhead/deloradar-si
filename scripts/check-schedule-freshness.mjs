import { shouldSkipScheduledCapture } from '../source/schedule-freshness.js';
const url = 'https://machinefhead.github.io/deloradar-si/jobs.json';
const watchdogMode = process.env.WATCHDOG_MODE === '1';
let skip = false;
try {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok || Number(response.headers.get('content-length') || 0) > 35000000) {
    throw Error('Javni posnetek ni na voljo ali je prevelik');
  }
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > 35000000) throw Error('Javni posnetek je prevelik');
  const snapshot = JSON.parse(new TextDecoder().decode(bytes));
  skip = shouldSkipScheduledCapture(snapshot, Date.now(), watchdogMode ? 12 * 3600000 : 9 * 3600000);
  console.error('12h urnik: zadnji celotni zajem ' +
    (snapshot.lastFullCheckedAt || snapshot.checkedAt || 'ni znan') +
    '; ' + (skip ? 'rezervni zagon ne ponovi zajema' : 'izvedi celotni zajem'));
} catch (error) {
  if (watchdogMode) throw error; // Nadzorni zajem se ob neznanem stanju ne sme sprožiti.
  console.error('12h urnik: preverjanje svežine ni uspelo (' +
    String(error?.message || error).slice(0, 120) +
    '); zaradi varnosti razpoložljivosti izvedi celotni zajem');
}
process.stdout.write('skip_full=' + (skip ? 'true' : 'false') + '\n');
