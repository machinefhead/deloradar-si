import { isWatchdogCaptureDue } from '../source/capture-watchdog.js';
const url = 'https://machinefhead.github.io/deloradar-si/jobs.json';
const response = await fetch(url, {
  headers: { accept: 'application/json', 'cache-control': 'no-cache' },
  signal: AbortSignal.timeout(20000),
});
if (!response.ok || Number(response.headers.get('content-length') || 0) > 35000000)
  throw Error('Nadzor zajema: javni posnetek je nedosegljiv ali prevelik');
const bytes = await response.arrayBuffer();
if (bytes.byteLength > 35000000)
  throw Error('Nadzor zajema: javni posnetek je prevelik');
const snapshot = JSON.parse(new TextDecoder().decode(bytes));
const due = isWatchdogCaptureDue(snapshot);
console.error('Nadzor 12h: zadnji celotni zajem ' +
  (snapshot.lastFullCheckedAt || (snapshot.captureMode === 'full' ? snapshot.checkedAt : '') || '?') +
  '; ' + (due ? 'starejši od 12h – preveri aktivne zajeme' : 'še svež – ne sproži ničesar'));
process.stdout.write('should_dispatch=' + (due ? 'true' : 'false') + '\n');
