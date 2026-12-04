// Kratek dejanski preizkus prikaza, ki se izvede na GitHub Actions po gradnji.
// Uporabi samo lokalni rezultat dist/, brez obiskovanja zunanjih portalov.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const server = createServer(async (request, response) => {
  const filename = new URL(request.url, 'http://127.0.0.1').pathname === '/jobs.json' ? 'jobs.json' : 'index.html';
  try {
    const content = await readFile(new URL('../dist/' + filename, import.meta.url));
    response.writeHead(200, { 'content-type': filename.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' });
    response.end(content);
  } catch {
    response.writeHead(500);
    response.end('Datoteka ni na voljo');
  }
});

let browser;
try {
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', error => error ? reject(error) : resolve()));
  browser = await chromium.launch({
    ...(process.env.DELORADAR_CHROME_PATH ? { executablePath: process.env.DELORADAR_CHROME_PATH } : { channel: 'chrome' }),
    headless: true, args: ['--no-sandbox'],
  });
  const snapshot = JSON.parse(await readFile(new URL('../dist/jobs.json', import.meta.url)));
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport, locale: 'sl-SI' });
    const errors = [];
    const downloads = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('download', download => downloads.push(download));
    await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded' });
    await page.locator('button.jobtitle').first().waitFor({ timeout: 20000 });
    assert.equal(downloads.length, 0, 'JSON se ne sme prenesti samodejno ob odprtju strani');
    assert.equal(await page.locator('#viri, #planned, footer.bottom').count(), 0, 'Odstranjena spodnji katalog in besedilo');
    assert.equal(await page.locator('#sourceDetails').evaluate(element => element.open), false,
      'Seznam povezanih virov mora biti na telefonu in računalniku privzeto zaprt');
    assert.equal(await page.locator('#sourceStatus').isVisible(), false,
      'Zaprt seznam ne sme podaljševati strani');
    assert.match(await page.locator('#sourceSummary').innerText(), /virov dosegljivih/,
      'Dosegljivost mora biti vidna neposredno ob puščici znotraj panela');
    assert.equal((await page.locator('.sourcespanel .sectionlabel').innerText()).toLocaleLowerCase('sl'), 'stanje povezav',
      'Uokvirjeno stanje povezav mora ohraniti prejšnji naslov');
    const expectedNext = await page.evaluate(fullAt => {
      const now=new Date(), min=Date.parse(fullAt||'');
      const valid=Number.isFinite(min)&&min<=now.getTime();
      const midnight=new Date(now.getTime());midnight.setUTCHours(0,0,0,0);
      let next;
      for(let d=0;d<5&&!next;d++){
        const day=new Date(midnight.getTime());day.setUTCDate(day.getUTCDate()+d);
        const minutes=valid?[323,347,1043,1067]:[323,1043];
        for(const minute of minutes){
          const candidate=new Date(day.getTime()+minute*60000);
          if(candidate>now&&(!valid||candidate.getTime()-min>=9*3600000)){
            next=candidate;break;
          }
        }
      }
      return 'Naslednji celotni zajem (predviden): ' +
        new Intl.DateTimeFormat('sl-SI',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Ljubljana'}).format(next);
    },snapshot.captureMode==='incremental'?snapshot.lastFullCheckedAt:snapshot.checkedAt);
    assert.equal(await page.locator('#nextUpdate').innerText(), expectedNext, 'Pravilni predvideni naslednji 12-urni zajem');
    const fullCapture = snapshot.captureMode === 'incremental' ? snapshot.lastFullCheckedAt : snapshot.checkedAt;
    const fullCaptureLabel = fullCapture ? new Intl.DateTimeFormat('sl-SI', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Ljubljana',
    }).format(new Date(fullCapture)) : '—';
    const fullSummary = snapshot.captureMode === 'incremental' ? snapshot.lastFullCaptureSummary : snapshot.captureSummary;
    assert.equal(await page.locator('#updated').innerText(), 'Zadnji celotni zajem: ' + fullCaptureLabel + (fullSummary?.failed ? ' (' + fullSummary.successful + '/' + fullSummary.total + ')' : ''),
      'Ciljni zajemi ne smejo spremeniti datuma zadnjega celotnega zajema v glavi');
    const headerLayout = await page.evaluate(() => ({
      // Produkcijska stran zamenja gumb z varno povezavo na GitHub Actions.
      refresh: document.querySelector('.refreshbox .refresh').getBoundingClientRect().toJSON(),
      metadata: document.querySelector('.refreshmeta').getBoundingClientRect().toJSON(),
      topbar: document.querySelector('.topbar').getBoundingClientRect().toJSON(),
    }));
    assert.ok(headerLayout.refresh.left > headerLayout.metadata.left,
      'Gumb Osveži mora biti na desni strani obeh podatkov o zajemu');
    assert.ok(Math.abs(headerLayout.refresh.right - headerLayout.topbar.right) < 3,
      'Gumb Osveži mora biti poravnan čisto na desni rob glave');
    assert.equal(await page.locator('#sourcesToggle .combo-chevron').count(), 1,
      'Povzetek virov mora imeti eno puščico za razpiranje');
    await page.locator('#sourcesToggle').click();
    assert.equal(await page.locator('#sourceDetails').evaluate(element => element.open), true);
    assert.equal(await page.locator('#sourceStatus').isVisible(), true,
      'Gumb mora omogočiti prikaz vseh povezanih virov');
    assert.equal(await page.locator('#sourceStatus .sourceitem').first().evaluate(element =>
      getComputedStyle(element).borderBottomWidth), '0px',
    'Posamezne vrstice povezanih virov nimajo ločilnih črt');
    const sourceLayout = await page.locator('#sourceStatus').evaluate(element => ({
      height: element.clientHeight, fullHeight: element.scrollHeight,
      badges: [...element.querySelectorAll('.sourceitem .pill')].slice(0, 12).map(badge => badge.getBoundingClientRect().right),
    }));
    assert.ok(sourceLayout.fullHeight <= sourceLayout.height + 1,
      'Celoten seznam se mora odpreti brez notranjega drsnika');
    assert.ok(sourceLayout.badges.every(right => Math.abs(right - sourceLayout.badges[0]) < 2),
      'Število oglasov mora biti pri vseh virih poravnano v isti desni koloni');
    assert.equal(await page.locator('#sourceInsights').evaluate(element => element.open), false,
      'Podrobnosti in dvojniki so privzeto ločeni in zaprti');
    const detailsLayout = await page.evaluate(() => {
      const area = document.querySelector('#sourceInsights').getBoundingClientRect();
      const main = document.querySelector('.mainpanel').getBoundingClientRect();
      const aside = document.querySelector('.sidebar').getBoundingClientRect();
      return { x: area.left, width: area.width, mainX: main.left,
        mainWidth: main.width, sidebarWidth: aside.width };
    });
    assert.ok(Math.abs(detailsLayout.x - detailsLayout.mainX) < 3 &&
      Math.abs(detailsLayout.width - detailsLayout.mainWidth) < 3,
      'Podrobnosti zajema morajo biti v širokem glavnem stolpcu pod oglasi');
    if (viewport.width > 770) assert.ok(detailsLayout.width > detailsLayout.sidebarWidth,
      'Tehnična poročila ne smejo biti stisnjena v ozko stransko vrstico');
    assert.equal(await page.locator('#notice .notice').count(), 0,
      'Stalen opozorilni pas ne sme ponavljati težav posameznih virov');
    await page.locator('#sourceInsights > summary').click();
    assert.match(await page.locator('#sourceInsightsBody').innerText(), /Posnetek in čas zajema/,
      'Razdelek mora jasno ločiti čas posnetka in celotnega zajema');
    assert.match(await page.locator('#sourceInsightsBody').innerText(), /Popolnost objavljenih podatkov/,
      'Razdelek mora prikazovati popolnost oglasov');
    assert.match(await page.locator('#sourceInsightsBody').innerText(), /Dvojniki med viri/,
      'Razdelek mora prikazati skupine označenih dvojnikov');
    assert.equal(await page.locator('#reloadSnapshot').isVisible(), true,
      'Na voljo mora biti ročno branje najnovejšega objavljenega posnetka');
    if(viewport.width>770){
      await page.locator('#reloadSnapshot').click();
      await page.locator('#reloadSnapshot').isEnabled();
      assert.equal(await page.locator('#sourceInsights').evaluate(e=>e.open),true,
        'Osvežitev podatkov ne sme zapreti pregleda statistik');
      assert.equal(await page.locator('#sourceInsightsBody').innerText().then(x=>x.includes('Posnetek in čas zajema')),true);
    }
    assert.match(await page.locator('#sourceInsightsBody').innerText(), /ZRSZ|LinkedIn|Verjetni dvojniki|Dvojniki med viri/,
      'Razširljive tehnične podrobnosti zajema morajo ostati dostopne');
    await page.locator('#sourceInsights > summary').click();
    assert.equal(await page.locator('#sourcesToggle .combo-chevron').evaluate(element => getComputedStyle(element).transform === 'none'), false,
      'Puščica se mora ob razširitvi obrniti');
    const visibleSources = snapshot.sources.filter(s => s.status !== 'live' || s.count > 0);
    assert.equal(await page.locator('#sourceStatus .sourceitem').filter({ hasText: 'LinkedIn Jobs' }).count(), Number(visibleSources.some(s=>s.id==='linkedin')),
      'LinkedIn mora biti med povezanimi viri in prikazati napredek HTTP pregleda');
    assert.equal(await page.locator('#sourceStatus a.name').count(), visibleSources.length,
      'Prikazani viri morajo imeti izvorno povezavo; uspešno preverjeni prazni viri so skriti');
    assert.equal(await page.locator('#sourceStatus .sourceitem').first().evaluate(element=>getComputedStyle(element).paddingTop),'3px');
    assert.equal(await page.locator('#sourceStatus .sourceitem').first().evaluate(element=>getComputedStyle(element).paddingBottom),'3px');
    await page.locator('#sourcesToggle').click();
    assert.equal(await page.locator('#sourceDetails').evaluate(element => element.open), false,
      'Seznam mora biti mogoče ponovno skriti');

    if (viewport.width === 1440) {
      const target = snapshot.jobs.find(job => job.source === 'EURES' && /Chauffeur_in/.test(job.title)) || snapshot.jobs[0];
      await page.locator('#search').fill(target.title);
      assert.match(await page.locator('#activeFilters').innerText(), /Iskanje:/,
        'Izbrano iskanje mora biti kot odstranljiv čip pod gumbi JSON');
      await page.locator('button.jobtitle').first().waitFor({ timeout: 10000 });
      const [filteredDownload] = await Promise.all([
        page.waitForEvent('download'), page.locator('#exportFiltered').click(),
      ]);
      const filtered = JSON.parse(await readFile(await filteredDownload.path(), 'utf8'));
      assert.match(filteredDownload.suggestedFilename(), /^deloradar-filtrirani-\d{4}-\d{2}-\d{2}\.json$/);
      assert.equal(filtered.scope, 'filtered');
      assert.ok(filtered.jobs.some(job => job.id === target.id), 'Filtrirani JSON mora vsebovati poiskan oglas');
      assert.ok(filtered.total <= snapshot.jobs.length, 'Filtrirani JSON mora upoštevati izbor na strani');
      await page.locator('#activeFilters [data-remove-filter="search"]').click();
      assert.equal(await page.locator('#search').inputValue(), '',
        'X na zgornjem čipu mora odstraniti iskanje v osnovnem filtru');
      await page.locator('#published').selectOption('7');
      assert.match(await page.locator('#activeFilters').innerText(), /Objava:/,
        'Čip za datum objave mora biti na voljo nad tabelo');
      await page.locator('#activeFilters [data-remove-filter="published"]').click();
      assert.equal(await page.locator('#published').inputValue(), '',
        'X na datumu objave mora ponastaviti prvotni combobox');
      for (const id of ['published', 'deadline', 'myStatus', 'sort']) {
        const look = await page.locator('#' + id).evaluate(element => ({
          appearance: getComputedStyle(element).appearance,
          backgroundImage: getComputedStyle(element).backgroundImage,
        }));
        assert.equal(look.appearance, 'none', 'Izbirnik ' + id + ' mora uporabljati poenoteno puščico');
        assert.notEqual(look.backgroundImage, 'none', 'Puščica mora biti vidna pri ' + id);
      }
      const arrowLook = await page.evaluate(() => ['#published', '#deadline', '#myStatus', '#sort', '#sourcesToggle .combo-chevron']
        .map(selector => {
          const style = getComputedStyle(document.querySelector(selector));
          return { image: style.backgroundImage, size: style.backgroundSize };
        }));
      assert.ok(arrowLook.every(item => item.size === '14px 14px' && item.image === arrowLook[0].image),
        'Vse puščice morajo uporabljati isti SVG in identično velikost 14 × 14 px');
      await page.locator('select.state').first().selectOption('interested');
      assert.notEqual(await page.locator('select.state').first().evaluate(element => getComputedStyle(element).backgroundImage), 'none',
        'Puščica mora ostati vidna tudi pri označenem statusu oglasa');
      await page.locator('#multi-sourceFilter .multi-trigger').click();
      const firstOption = page.locator('#multi-sourceFilter .multi-option input[type="checkbox"]').first();
      await firstOption.check();
      assert.equal(await page.locator('#activeFilters [data-remove-filter="sourceFilter"]').count(), 1,
        'Izbrani portal mora biti prikazan kot odstranljiv čip nad tabelo');
      await page.locator('#activeFilters [data-remove-filter="sourceFilter"]').click();
      assert.equal(await page.locator('#activeFilters [data-remove-filter="sourceFilter"]').count(), 0,
        'X pri portalu mora odstraniti samo označeni portal');
      const [allDownload] = await Promise.all([
        page.waitForEvent('download'), page.locator('#exportAll').click(),
      ]);
      const exported = JSON.parse(await readFile(await allDownload.path(), 'utf8'));
      assert.match(allDownload.suggestedFilename(), /^deloradar-vsi-oglasi-\d{4}-\d{2}-\d{2}\.json$/);
      assert.equal(exported.scope, 'all');
      assert.equal(exported.total, snapshot.jobs.length, 'Celoten JSON mora vsebovati vse oglase');
      assert.deepEqual(exported.planned, snapshot.planned,
        'Celoten JSON mora vključiti tudi stanje še nepovezanih portalov');
      if (snapshot.jobs.some(job => job.source === 'EURES')) {
        assert.equal(exported.jobs.filter(job => job.source === 'EURES').length,
          snapshot.jobs.filter(job => job.source === 'EURES').length, 'Izvoz mora vključiti tudi EURES');
      }
    }
    await page.locator('button.jobtitle').first().click();
    await page.locator('#jobDialog[open]').waitFor({ timeout: 5000 });
    const content = await page.locator('#jobDetailBody').innerText();
    assert.match(content, /Podrobnosti razpisa/);
    assert.match(content, /Kje, kdaj in pri kom/);
    assert.ok(/Odpri izvorni oglas|Preveri v iskalniku ZRSZ/.test(content));
    const bounds = await page.locator('#jobDialog').evaluate(element => ({ width: element.clientWidth, scrollWidth: element.scrollWidth }));
    assert.ok(bounds.scrollWidth <= bounds.width + 2, 'Dialog ne sme zahtevati vodoravnega drsenja');
    await page.locator('#closeJobDialog').click();
    assert.equal(await page.locator('#jobDialog').evaluate(element => element.open), false);
    if (viewport.width === 1440) {
      const missingZrsz = snapshot.jobs.find(job => job.source === 'ZRSZ / PoiščiDelo' &&
        /^IE\d+$/.test(String(job.reference)) && !String(job.url).includes('?idp='));
      if (missingZrsz) {
        await page.goto('http://127.0.0.1:' + server.address().port + '/?oglas=' + encodeURIComponent(missingZrsz.id));
        await page.locator('#jobDialog[open]').waitFor({ timeout: 20000 });
        assert.equal(await page.locator('#jobDetailBody #detailTitle').innerText(), missingZrsz.title,
          'Deljiva povezava do IE oglasa mora odpreti pravilen in ne poljuben opis');
        assert.match(await page.locator('#jobDetailBody').innerText(), new RegExp(missingZrsz.reference),
          'Pri deljivem opisu mora ostati registrska številka ZRSZ');
        assert.match(await page.locator('#jobDetailBody .detailprimary').innerText(), /Preveri v iskalniku ZRSZ/,
          'Iskanje ZRSZ mora ostati pošteno označeno, ne kot preverjena neposredna povezava');
        assert.equal(await page.locator('#jobDetailBody .detailactions a').filter({ hasText: 'Povezava do opisa v DeloRadarju' }).count(), 0,
          'Odvečen lastni link v podrobnostih ni prikazan');
      }
    }
    assert.deepEqual(errors, [], 'Brskalniška skripta ne sme povzročiti napake');
    await page.close();
  }
  console.log('OK: prikaz na računalniku in telefonu ter oba JSON izvoza izključno ob kliku');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
