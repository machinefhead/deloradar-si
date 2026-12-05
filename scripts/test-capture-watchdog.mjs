import assert from 'node:assert/strict';
import { isWatchdogCaptureDue } from '../source/capture-watchdog.js';
import { shouldSkipScheduledCapture } from '../source/schedule-freshness.js';
const now = Date.parse('2026-12-04T20:00:00Z');
const fresh = { checkedAt:'2026-12-04T19:58:00Z',
  lastFullCheckedAt:'2026-12-04T09:00:01Z', captureMode:'incremental' };
assert.equal(isWatchdogCaptureDue(fresh,now),false);
assert.equal(isWatchdogCaptureDue({...fresh,lastFullCheckedAt:'2026-12-04T08:00:00Z'},now),true);
assert.equal(isWatchdogCaptureDue({...fresh,lastFullCheckedAt:'2026-12-04T08:00:01Z'},now),false);
assert.equal(isWatchdogCaptureDue({captureMode:'full',checkedAt:'2026-12-04T08:00:00Z'},now),true);
assert.equal(isWatchdogCaptureDue(
  {captureMode:'full',checkedAt:'2026-12-05T11:49:08.621Z'},
  Date.parse('2026-12-05T23:49:08.620Z')),false,
  'Nadzorni urni zagon nikoli ne prehiti 12 ur');
assert.equal(isWatchdogCaptureDue(
  {captureMode:'full',checkedAt:'2026-12-05T11:49:08.621Z'},
  Date.parse('2026-12-05T23:49:08.621Z')),true,
  'Po 12 urah se nadzor lahko odloči za nov zajem');

assert.throws(()=>isWatchdogCaptureDue({checkedAt:'2026-12-04T19:00:00Z',captureMode:'incremental'},now),/veljavnega datuma/);
assert.throws(()=>isWatchdogCaptureDue({lastFullCheckedAt:'nonsense'},now),/veljavnega datuma/);
assert.throws(()=>isWatchdogCaptureDue({lastFullCheckedAt:'2026-12-05T00:00:00Z'},now),/veljavnega datuma/);
assert.throws(()=>isWatchdogCaptureDue(null,now),/neveljavni/);
assert.equal(shouldSkipScheduledCapture(fresh,now,12*3600000),true);
assert.equal(shouldSkipScheduledCapture({...fresh,lastFullCheckedAt:'2026-12-04T08:00:00Z'},now,12*3600000),false);
console.log('Nadzor 12h: preizkusi datumov, varna napaka in preverjanje podvojitev OK');
