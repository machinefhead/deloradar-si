const DEFAULT_SNAPSHOT_URL = 'https://machinefhead.github.io/deloradar-si/jobs.json';

export async function fetchPublicSnapshot({
  url = DEFAULT_SNAPSHOT_URL,
  fetchImpl = fetch,
  timeoutMs = 60_000,
  maxBytes = 35_000_000,
  cacheKey = `${process.env.GITHUB_RUN_ID || 'local'}-${process.env.GITHUB_RUN_ATTEMPT || '1'}-${Date.now()}`,
} = {}) {
  if (typeof url !== 'string' || !url.startsWith('https://') ||
      !Number.isInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 120_000 ||
      !Number.isInteger(maxBytes) || maxBytes < 100 || maxBytes > 50_000_000 ||
      typeof cacheKey !== 'string' || !cacheKey.trim()) {
    throw Error('Javni posnetek: neveljavne nastavitve');
  }

  const requestUrl = new URL(url);
  requestUrl.searchParams.set('_refresh', cacheKey);
  const response = await fetchImpl(requestUrl, {
    headers: {
      accept: 'application/json',
      'cache-control': 'no-cache, no-store, max-age=0',
      pragma: 'no-cache',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (response.status !== 200) throw Error('Javni posnetek: HTTP ' + response.status);
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > maxBytes) throw Error('Javni posnetek: odgovor je prevelik');

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 100 || bytes.length > maxBytes) throw Error('Javni posnetek: velikost ni veljavna');
  const snapshot = JSON.parse(bytes.toString('utf8'));
  if (!Array.isArray(snapshot?.jobs) || !Array.isArray(snapshot?.sources) ||
      !Number.isFinite(Date.parse(snapshot.checkedAt))) {
    throw Error('Javni posnetek: manjkajo zahtevana polja');
  }
  return {
    snapshot,
    bytes,
    url: requestUrl.toString(),
    age: response.headers.get('age') || null,
    etag: response.headers.get('etag') || null,
  };
}
