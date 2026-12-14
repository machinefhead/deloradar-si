// Read-only pregled javnih Trenkwalder JavaScript paketov.
// Ne izpisuje API ključev, ne kliče iskalnega API-ja in ne uvaža oglasov.
const SITE = 'https://si.trenkwalder.com';
const APP_ID = '02IH9HMLGA';
const MAX_SCRIPTS = 16;

async function read(url, maxBytes = 3_000_000) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    headers: {
      accept: 'text/html,application/javascript,*/*',
      'user-agent': 'DeloRadar/0.1 (public job listing audit)',
    },
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  const value = await response.text();
  if (Buffer.byteLength(value) > maxBytes) throw Error('Prevelik javni odgovor');
  return value;
}

function safeScriptUrl(value) {
  try {
    const url = new URL(value, SITE);
    if (url.hostname !== 'si.trenkwalder.com' ||
        !url.pathname.startsWith('/_next/static/') ||
        !/\.js$/i.test(url.pathname)) return '';
    url.search = '';
    url.hash = '';
    return url.href;
  } catch {
    return '';
  }
}

function hasPublicKeyPattern(value) {
  const patternA = new RegExp("(?:em|init|algoliasearch|createSearchClient)\\\\s*\\\\(\\\\s*[\\\"']" +
    APP_ID + "[\\\"']\\\\s*,\\\\s*[\\\"'][a-f0-9]{32}[\\\"']", 'i');
  const patternB = new RegExp("[\\\"']" + APP_ID + "[\\\"']\\\\s*,\\\\s*[\\\"'][a-f0-9]{32}[\\\"']", 'i');
  return patternA.test(value) || patternB.test(value);
}

try {
  const page = await read(SITE + '/jobs');
  const sources = [...page.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)]
    .map(match => safeScriptUrl(match[1])).filter(Boolean);
  const urls = [...new Set(sources)].slice(0, MAX_SCRIPTS);
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(3, urls.length) }, async () => {
    while (next < urls.length) {
      const url = urls[next++];
      try {
        const script = await read(url);
        results.push({
          path: new URL(url).pathname,
          bytes: Buffer.byteLength(script),
          appIdPresent: script.includes(APP_ID),
          keyPatternPresent: hasPublicKeyPattern(script),
          algoliaReferencePresent: /algolia/i.test(script),
        });
      } catch (error) {
        results.push({ path: new URL(url).pathname, error: String(error.message || error).slice(0, 100) });
      }
    }
  }));
  const inline = [...page.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).join('\n');
  console.log('DELOLADAR_TRENKWALDER_PROBE ' + JSON.stringify({
    pageTitle: (page.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/<[^>]+>/g, '').slice(0, 100),
    appIdInHtml: page.includes(APP_ID),
    keyPatternInInlineScript: hasPublicKeyPattern(inline),
    totalSameOriginNextScripts: new Set(sources).size,
    scannedScripts: results.length,
    scripts: results.sort((a, b) => a.path.localeCompare(b.path)),
  }));
} catch (error) {
  console.log('DELOLADAR_TRENKWALDER_PROBE ' + JSON.stringify({
    error: String(error.message || error).slice(0, 160),
  }));
}
