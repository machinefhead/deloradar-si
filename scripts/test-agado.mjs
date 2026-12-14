import assert from 'node:assert/strict';
import { getAgado } from '../source/collector.js';
import { failureKind } from '../source/resilient-capture.js';

let calls = 0;
await assert.rejects(getAgado({
  pauseMs: 0,
  fetchText: async () => {
    calls++;
    return '<html><head><title>One moment, please...</title></head>' +
      '<body><div id="cf-chl-widget">challenge-platform</div></body></html>';
  },
}), /anti-bot challenge/);
assert.equal(calls, 1, 'Po zaznanem izzivu se nadomestne poti ne poskuša obiti');
assert.equal(failureKind(new Error('Agado: Cloudflare anti-bot challenge (HTTP 200)')), 'access-denied');

let fallbackCalls = 0;
await assert.rejects(getAgado({
  pauseMs: 0,
  fetchText: async () => { fallbackCalls++; return '<html><body>Stran brez oglasov</body></html>'; },
}), /nobena od dveh javnih povezav/);
assert.equal(fallbackCalls, 2, 'Ob običajni neprepoznani strani se še vedno preveri uradna nadomestna pot');

console.log('Agado: Cloudflare izziv je prepoznan kot access-denied; predpomnjeni oglasi se ne zamenjajo s praznim seznamom.');
