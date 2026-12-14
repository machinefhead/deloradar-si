// Omejeno preverjanje odziva štirih javnih uradnih strani iz GitHub okolja.
// En zahtevek na URL, brez preusmeritev, prijave, piškotkov ali odklepanja
// 403/429; ne spreminja podatkov in ne shranjuje vsebine strani.
const candidates = [
  { id: 'agadoPrimary', url: 'https://www.agado.si/iskalci/69/prosta-delovna-mesta' },
  { id: 'agadoSecondary', url: 'https://www.agado.si/Jobs/HomeSearch' },
  { id: 'agadoLanding', url: 'https://www.agado.si/iskalci' },
  { id: 't2', url: 'https://www.t-2.net/seznam-prostih-delovnih-mest' },
  { id: 't2Detail', url: 'https://www.t-2.net/prosto-delovno-mesto-inzenirka-za-it-sisteme-mz-0326' },
];
for (const item of candidates) {
  const started = Date.now();
  try {
    const response = await fetch(item.url, { redirect: 'manual',
      headers: { accept: 'text/html', 'user-agent': 'DeloRadar/0.1 (public job listing audit)' },
      signal: AbortSignal.timeout(15000) });
    const data = { id: item.id, status: response.status, durationMs: Date.now()-started,
      type: String(response.headers.get('content-type')||'').slice(0,100),
      location: String(response.headers.get('location')||'').slice(0,150) };
    if (response.status === 200 && data.type.includes('text/html')) {
      const expected = Number(response.headers.get('content-length')||0);
      if (expected > 1000000) throw Error('Prevelik odgovor');
      const html = await response.text();
      if(Buffer.byteLength(html) > 1000000)throw Error('Prevelik odgovor');
      data.bytes=Buffer.byteLength(html);
      if(item.id.startsWith('agado')){
        data.cards=(html.match(/\bsingle_job_student\b/gi)||[]).length;
        data.jobLinks=(html.match(/\/iskalci\/69\/vsa-prosta-delovna-mesta\/j\d+/gi)||[]).length;
        data.altJobLinks=(html.match(/\/vsa-prosta-delovna-mesta\/j\d+/gi)||[]).length;
        data.genericCards=(html.match(/\/Jobs\/(?:Job|Details|Detail)\//gi)||[]).length;
        data.reportedJobs=Number(html.match(/(?:Trenutno na voljo|Aktualna prosta delovna mesta:?)[^0-9]{0,20}(\d+)/i)?.[1]||0);
        data.title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/<[^>]+>/g,'').slice(0,100);
      }else{
        data.listHeadings=(html.match(/\bZaposlujemo\b/gi)||[]).length;
        data.jobLinks=(html.match(/href=["'][^"']*prosto-delovno-mesto-[^"']+["']/gi)||[]).length;
      }
    }
    console.log('DELOLADAR_FAILED_SOURCE_PROBE '+JSON.stringify(data));
  } catch(error) {
    console.log('DELOLADAR_FAILED_SOURCE_PROBE '+JSON.stringify({
      id:item.id, error:String(error?.message||error).slice(0,160),
      durationMs:Date.now()-started }));
  }
}
