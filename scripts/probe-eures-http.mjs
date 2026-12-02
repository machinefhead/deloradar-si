// Enkraten javni EURES preizkus: ena stran seznama, največ štiri podrobnosti.
// Ne objavlja podatkov in ne obiskuje nobenega drugega zaposlitvenega vira.
import { fetchEuresAdditional } from '../source/eures-source.js';
const started = Date.now();
const result = await fetchEuresAdditional({
  pages: 1, startPage: 1, pageSize: 50, maxDetails: 4, concurrency: 1,
  pauseMs: 350, existingJobs: [], previousCheckedAt: {},
});
const summary = { results: result.stats.searchHits,
  detailRequests: result.stats.candidates, verifiedIds: Object.keys(result.checkedAt).length,
  unique: result.jobs.length, failures: result.stats.failures,
  elapsedMs: Date.now() - started };
console.log('EURES_CILJNI_HTTP_PROBE ' + JSON.stringify(summary));
if (summary.results < 1 || summary.detailRequests > 4)
  throw Error('EURES: neprepoznan oziroma prevelik diagnostični javni pregled');
