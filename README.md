# DeloRadar 🇸🇮

Osebni pregled slovenskih zaposlitvenih oglasov: [odpri DeloRadar na GitHub Pages](https://machinefhead.github.io/deloradar-si/). Podatki se posodobijo po uspešnem zajemu in objavi v GitHub Actions; sam obisk strani ne sproži novih poizvedb na zaposlitvene portale.

## Obratovanje in urnik (4. december 2026)

- Osrednji namen: čim več aktualnih slovenskih razpisov z vsemi izvirno objavljenimi podatki na 12 ur; manjkajočih vrednosti ne ugibamo.
- Diagnostika javnih virov 14. 12. 2026: Novartis je zaradi prekrivanja strani najprej vrnil 55 različnih ID-jev; rezervno združevanje obeh javnih vrstnih redov je pri ciljnem uvozu potrdilo 61 oglasov. Agado vrača zaščitni izziv ali ECONNRESET, T-2 vrača HTTP 403, EURES pa ob veljavnem JSON-u občasno HTTP 502 oziroma timeout; sledi ponovni ciljni zajem po uvedenih ponovitvah.
- ZRSZ neposredne povezave, 14. 12. 2026: vseh 821 preostalih kandidatov je bilo preverjenih v osmih ciljnih serijah; 821/821 potrjenih, 0 neskladij, 0 napak in 0 kandidatov v čakalni vrsti. Še 200 oglasov nima primernega kandidata za samodejno povezavo. Datum zadnjega celotnega zajema je ostal nespremenjen.
- Optius, 14. 12. 2026: ciljni uvoz je ohranil vseh 320 RSS-oglasov; podrobnosti pa so omejene (1 zavrnjena zahteva, 4 odložene, 315 za pozneje). En javni vzorec je parser pravilno prepoznal (1.346 znakov, pogoji in ugodnosti), vendar to ne potrjuje dostopa do vseh strani. Delni opisi ostanejo označeni.
- Mjob (študentsko delo), 14. 12. 2026: stanje pred naslednjo ciljno serijo je 1.343/1.817 preverjenih povezav; 474 podrobnosti ostaja v zaostanku. Omejitev ostaja 80 podrobnosti na zagon (60 najnovejših in 20 iz zaostanka).
- Glavni časovni sprožilec v `.github/workflows/pages.yml` je 05:23 in 17:23 UTC, rezervni 05:47 in 17:47 UTC. GitHub Actions `schedule` lahko zamuja ali izpusti posamezne dogodke; zgolj vpis `cron` ni zagotovilo izvedbe.
- Varovalka prebere čas zadnjega **celotnega** zajema v javnem `jobs.json` in prepreči ponovitev, če je bil izveden pred manj kot devetimi urami. Ne štejejo samo objave videza in ciljni uvozi.
- Pregled dne 4. 12. 2026 je potrdil celotni samodejni zajem, začet ob 06:09 UTC in objavljen z 11.556 oglasi; dogodek ob 14:06 UTC je zaradi varovalke preskočil podvojeni zajem. Zadnji starejši evidentirani urniški dogodek je iz 30. 11. 2026. **Vzrok za manjkajoče dogodke vmes ni potrjen.**
- Ročni celotni zajem se sproži le na izrecno uporabnikovo zahtevo; na glavnem `push` ga izbere oznaka `[capture:full]` v sporočilu commita ali ročni `workflow_dispatch` z `mode=full`. Po vsakem celotnem zajemu se izvede samodejna revizija popolnosti pred objavo.

## Zadnje preverjeno stanje (26. november 2026)

- **Razširitev 12 velikih virov, strogi lokalni zajem 26. novembra 2026 ob 22:22 UTC:** **11.689 oglasov iz 68/68 dosegljivih virov**. Trenkwalderjev javni iskalni JSON zdaj vrne **110** celotnih oglasov namesto prvih 30; priključenih je še **11 novih delodajalcev**: Novartis (39), RCS (26), n8n (20), Palfinger (19), Akrapovič (16), Unior (15), Minor Hotels (12), Ruby Labs (12), Arriva (11), HRM rešitve (11) in Sandoz (10). V primerjavi s prejšnjimi 11.418 zapisi je **271 dodatnih**. Pri vseh 301 razpisih tega paketa so preverjeni poln opis, slovenska lokacija in izvirni HTTPS URL; ni podvojenih ID-jev ali izrecno tujih lokacij. Zabeleženih je 21 reverzibilnih skupin dvojnikov celotnega posnetka. Za Trenkwalder uporabimo javni iskalnik, za n8n/Ruby Labs uradni Ashby JSON, za druge javni JobPosting in strogo preverjeno izvirno domeno. To je lokalni rezultat pred preverbo v GitHub Actions in objavo.
- Prejšnja preverjena različica s Celtro (26. november 2026): **11.020 oglasov iz 29 dosegljivih virov**; Celtra je prispevala šest izvirnih slovenskih objav s polnimi opisi.
- **Novi paket osmih dodatnih virov, strogi lokalni zajem 26. novembra 2026 ob 20:20 UTC:** **11.051 oglasov iz 37/37 dosegljivih virov**. Speechify (1), Outfit7 (6), Plume (5), Teads (4), Povio (4), D-ploy (9), Laundryheap (1) in SOFMEDICA (2) so dodali **32** razpisov s celotnim opisom. Celoten posnetek ima 0 podvojenih ID-jev, 0 izrecno tujih lokacij in 20 reverzibilno označenih skupin dvojnikov; pri novih osmih virih ni bil označen noben dvojnik. Ta podatek opisuje lokalni zajem, ne samodejno že objavljene spletne različice.
- **Naslednji paket sedmih povezanih virov, strogi lokalni zajem 26. novembra 2026 ob 20:58 UTC:** **11.087 oglasov iz 44/44 dosegljivih virov**. Bosch Group (11), Sportradar (10), JYSK Slovenija (9), Primark (3), Anton Paar (1), Moneyhub (1) in XDS (1) so dodali **36** slovenskih razpisov, vsak s celotnim opisom in neposredno HTTPS povezavo. Revizija: 0 podvojenih ID-jev, 0 izrecno tujih lokacij, 20 obstoječih reverzibilnih skupin dvojnikov, 0 novih skupin. Novartisov Workday je lokalno dodatno vrnil 75 slovenskih oglasov, vendar GitHub Actions zavrne že njegovo prvo HTTP-zahtevo s **429**, tudi po uvedbi časovnega razmika. Zato ga izločimo iz povezanih virov in jasno zabeležimo pod nepovezanimi, namesto da bi onemogočili redno osveževanje strani.
- **Tretji paket sedmih novih virov, strogi lokalni zajem 26. novembra 2026 ob 21:28 UTC:** **11.108 oglasov iz 51/51 dosegljivih virov**. Sunrise Robotics (10), Paradox (6), Axelera AI (1), AbbVie (1), Coface (1), Konecranes (1) in RWS TrainAI (1) so dodali **21** dejanskih razpisov. Vseh 21 ima celoten opis, datum, preverjeno slovensko lokacijo in neposredno HTTPS povezavo; ni osebnih e-poštnih stikov, podvojenih ID-jev ali dodatnih označenih dvojnikov. Celoten posnetek ima 20 obstoječih reverzibilnih skupin in 0 izrecno tujih lokacij. Izločili smo splošne prijave in številne strani brez slovenskih oglasov; neuspešne kandidate smo z razlogi dodali med nepovezane. Pred objavo velja še preverjanje na GitHub Actions.
- **Paket petih slovenskih virov, strogi lokalni zajem 26. novembra 2026 ob 21:47 UTC:** **11.152 oglasov iz 56/56 dosegljivih virov**. IZS – Borza dela (17), Hidria (7), LTH Castings (16), Telkom d.o.o. (3) in PSE d.o.o. (1) dodajajo **44 izvirnih zapisov**; vseh 44 ima poln razpoložljiv opis v besedilu in varen HTTPS URL. Pri IZS uradni URL vodi na seznam s povezanim ID-jem, podrobnosti pa stran prikazuje v pojavnem oknu; preostali delodajalci imajo neposreden oglas oziroma razdelek. Izločeni so tuji, potekli in splošni razpisi. Revizija: 0 podvojenih ID-jev, 0 izrecno tujih lokacij, 0 novih označenih dvojnikov in 20 obstoječih skupin. Za prve štiri vire je celoten opis pridobljen s skupno manj kot 50 dodatnimi HTTP-zahtevki, do tri hkrati in s premori; PSE ga vrne že na seznamu. To je rezultat lokalnega preverjanja pred objavo na GitHub Pages.
- **ZRSZ (izboljšana preslikava, lokalni zajem 26. 11. 2026): 3.947 aktualnih oglasov**, z besedilom del in nalog iz uradnega dnevnega JSON-a. Javni iskalnik ZRSZ je istočasno vrnil **3.796** zapisov, ker uporablja drugačen nabor. Pri **3.715 od 3.947** je številčni `idp` potrjen neposredno iz uradnega odgovora s registrsko številko; zadnji pregled je avtomatsko dodal še **58** preverjenih povezav iz strogo ujemajočih in večpomenskih kandidatov. Vseh **232** preostalih brez `idp` imajo registrsko predpono `IE`. Pri 12 kontrolnih zahtevah za poskusna ujemanja `IE` se registrske številke niso ujemale; povezav ne ugibamo. Pri njih ostane celoten opis v DeloRadarju in deljiva povezava `?oglas=zrsz%3AIE...`, izvorno iskanje pa je jasno označeno kot nepreverjeno. Za dodatne dvoumne kandidate uporabljamo omejene HTTP-zahtevke in predpomnilnik negativnih rezultatov.
- **Adecco: 146 aktualnih oglasov** v zadnjem lokalnem zajemu. Še 15 povezav v sitemapu je vračalo odstranjene/neveljavne zapise (npr. HTTP 410), kar ni več obravnavano kot napaka portala. Dopolnilne podrobnosti se osvežujejo postopno.
- **EURES: 25 dodatnih oglasov**, od tega 2 z navedenim krajem in 23 z državo Slovenijo, vendar brez potrjenega kraja. Vseh 25 vsebuje opis, pri 13 je objavljen tudi rok prijave. EURES je vključen v urnik; Careerjet kot agregator za zdaj ni prednostna naloga.
- **Manpower Slovenija:** neposreden HTTP-uvoz z več strani izvirnega seznama, postopnimi polnimi opisi podrobnosti in omejitvijo **20 novih HTTP-opisov na zagon** ter 14-dnevnim predpomnilnikom. Zadnji preverjeni seznam: **102 razpisa**.
- **WHC Slovenija (nekdanji Workforce):** povezani sta obe izvirni kategoriji **Workforce** in **Heads**. Izvirni aplikacijski HTTP vrne straničeni HTML (97 + 31 kartic na dan preverjanja); splošne prijave v bazo kandidatov in izrecno tuje lokacije izločimo. Posamezne oglase programsko dopolnimo z uradnim `JobPosting` in podatki o nalogah, ponudbi in pričakovanjih. Največ **24 podrobnih HTTP zahtevkov na gradnjo**, do trije sočasno, s 14-dnevnim predpomnilnikom. Brez brskalniškega odpiranja kartic.
- **e-Študentski Servis:** **2.141 objav** iz 43 straničenih HTTP odgovorov; opis, kraj, delovnik in plačilo preberemo neposredno iz seznama, brez dodatnih zahtevkov za podrobnosti. Vneseno je kot posebno označeno študentsko delo, brez ugibanja datuma objave.
- **Greenhouse/Lever:** pet izvirnih kariernih sistemov (Planet Labs, Wolt, Robinhood, Aleph, TSMG) je ob zajemu vrnilo skupaj **22 slovenskih razpisov**. Lever prenaša tudi ločena poglavja nalog in zahtev.
- **Competo (nova nadgradnja):** uradni portal `portal.digi.competo.si` uporablja neposreden JSON `portal/jobs`. Ob pregledu 26. 11. je vrnil 9 objav; osem naslovov ni imelo enakega naslova v obstoječem DeloRadarju. Po eno HTTP-zahtevo za seznam in največ tri vzporedne za manjkajoče opise, z 14-dnevnim predpomnilnikom. Celoten opis vsebuje naloge, pričakovanja in ponudbo; osebnih stikov ne objavljamo.
- **Celtra (nov vir):** uradni Trakstar RSS `/jobfeeds/celtra` vrne 9 izvirnih oglasov, od tega **6 za Slovenijo**. Vseh šest že vsebuje poln opis v istem RSS-odgovoru, stabilni ID, neposredni HTTPS URL in kraj Ljubljana. Samo **en HTTP-zahtevek na zajem**, brez obiskov posameznih oglasov. Pri preverjanju noben od šestih ni imel povsem enakega naziva pri delodajalcu Celtra v prejšnjem DeloRadarjevem posnetku.
- **Dvojniki:** trenutni najstrožji kriteriji so označili **20 parov**, med njimi en oglas IščiDelo, ki ustreza oglasu MojeDelo po nazivu, delodajalcu in kraju. IščiDelo za zdaj ohranimo zaradi možnosti novih unikatnih objav; sami oglasi v celotnem JSON-izvozu ostanejo nedotaknjeni.
- `dist/` vsebuje le `index.html` in `jobs.json`; zgodovinskih predogledov ZRSZ ne pakiramo več za objavo.

**JSON in podatki uporabnika:** objavljeni `jobs.json` shrani normalizirana dejansko pridobljena polja oglasov, status in število zapisov posameznega povezanega vira, katalog nepovezanih portalov ter datum zajema. Ne shranjuje celotnih surovih odgovorov portalov, zasebnih prijavnih podatkov ali uporabnikovih osebnih oznak. Gumb »Izvozi vse (JSON)« prenese vse trenutne oglase z razpoložljivimi polji, seznam virov in nepovezanih portalov, datum zajema/izvoza ter uporabnikova zaznamka `saved` in `status` za posamezen oglas. Izvoz filtriranih vsebuje še uporabljene filtre in alternativne zapise označenih dvojnikov. Zaznamki, statusi in nastavitve filtrov so sicer shranjeni samo v `localStorage` uporabnikovega brskalnika, ne na GitHubu in ne na drugih napravah.

## Načelo pridobivanja podatkov

**Podatke uvažamo programsko, prek HTTP in strukturiranih virov.** Zbiralnik ne uporablja brskalnika za odpiranje posameznih zaposlitvenih oglasov. Uporabljeni so JSON, XML, RSS, javni seznami, strukturirani podatki `JobPosting` ter omejeni neposredni HTTP-odgovori. Za vsebino, ki je vir ne objavi, ne izmišljamo vrednosti.

ZRSZ (`source/zrsz-official-http.js`):

1. Iz javnega aplikacijskega skripta programsko odkrijemo aplikacijski `user_key`. Ta ostane samo v pomnilniku, ne v kodi, dnevnikih ali izvoženem JSON-u.
2. Preberemo uradni dnevni `ProstaDelovnaMesta.json`, ki vsebuje tudi vsebino oglasov.
3. Preberemo straničeni uradni seznam oglasov, iz katerega dobimo kandidate za numerični `idp`.
4. Za dejansko povezavo združimo referenco in `idp` šele po preverjanju registrske številke z neposrednim HTTP-odgovorom za podrobnosti. Preverjeno preslikavo hranimo v `data/zrsz-idp-verified.json`.
5. Pri spremembi identifikatorja ali dvoumnem ujemanju pustimo iskalno povezavo, namesto da bi prikazali napačen oglas.
6. Ob vsakem načrtovanem zajemu uporabimo potrjene povezave iz prejšnjega objavljenega `jobs.json` in **samodejno preverimo največ 60 novih številčnih kandidatov** (do trije sočasni zahtevki s premorom). Registrska številka v odgovoru mora ustrezati današnjemu oglasu. Napačnih ujemanj ne preverjamo znova, začasne napake pa ostanejo ponovljive. Za spremembo dnevne omejitve je na voljo `ZRSZ_VERIFY_NEW_LIMIT`.

Neposredno preverjanje s seznama ni dovolj za zapise `IE`: v predhodnem primerjalnem preizkusu s 3.983 rezultati uradnega iskalnika se je enolično ujemalo le 2 od 255 takšnih referenc. Zato pri manjkajočih ne prikazujemo izmišljene povezave na ZRSZ, ampak omogočamo odpiranje točnega polnega opisa na DeloRadarju in ločeno predizpolnjeno iskanje izvornega portala. Povezava DeloRadar deluje, dokler je oglas v aktualnem JSON-posnetku.

Ob neposrednem ponovnem preverjanju 26. 11. 2026 je bilo med 3.947 oglasi dnevnega JSON-a 233 referenc `IE`. Za **81** od njih v 3.796 rezultatih uradnega iskalnika ni bilo niti enakega normaliziranega naziva; samo **ena** je imela hkrati enak naziv, delodajalca in rok. Javni aplikacijski JavaScript vsebuje pot za pridobitev podrobnosti po numeričnem ID-ju, ne pa povratne poizvedbe po registrski številki. Zato pri 232 `IE` ne ustvarimo ugibanih URL-jev.

Vključitev uradnega ZRSZ v zbiralnik: `ZRSZ_OFFICIAL_HTTP_ENABLED=1`. Ločeni `ZRSZ_JSON_URL` je podprt kot rezervna možnost. V uporabi ni nobenega zagona Chroma ali Playwrighta za ZRSZ.

## Povezani viri

| Vir | Programski način zajema |
| --- | --- |
| ZRSZ / PoiščiDelo | Uradni dnevni JSON, iskalnik in preverjanje ID-jev prek HTTP |
| Optius | 12 regionalnih RSS-virov; omejen dodatni HTTP opis |
| Kariera.si | Javni seznam in postopno dopolnjevanje opisa |
| GOV.SI | Straničeni javni razpisi |
| Atama, Agado | Javno dostopni seznami |
| Trenkwalder | Javni Algolia iskalni JSON, vse slovenske strani in poln opis iz največ dveh podatkovnih poizvedb; javni bralni ključ se med gradnjo prebere iz njihovih javnih JS datotek in ni shranjen v repozitoriju |
| Adecco | XML sitemap, HTTP Range za strukturirane podrobnosti, inkrementalni zajem |
| Rekruter | Uradni RSS |
| Nove zaposlitve, Lidl | XML sitemap in `JobPosting` |
| Kolektor | Uradni seznam delovnih mest |
| MojeDelo.com | Straničeni JSON in HTTP podrobnosti oglasa |
| Zaposlitev.info | Straničenje in strukturirani `JobPosting` |
| Mercator, IščiDelo | Javni seznami s straničenjem, kjer je na voljo |
| dm Slovenija, Nova Priložnost | Javni HTML oziroma sitemap in `JobPosting` |
| Manpower Slovenija | Straničeni javni HTML in omejene neposredne HTTP podrobnosti s predpomnilnikom |
| WHC Slovenija (Workforce in Heads) | Izvirni aplikacijski HTTP seznam obeh kategorij; omejene podrobnosti `JobPosting` |
| e-Študentski Servis (študentsko delo) | Javno straničen HTML, do 50 oglasov na zahtevek; ID, opis, kraj, plačilo, trajanje in delovnik brez obiska podstrani |
| Competo | Javni aplikacijski JSON: `/portal/jobs` in `/portal/jobs/{uid}`; postopni polni opisi in predpomnilnik |
| Celtra | Uradni Trakstar RSS z že objavljenimi polnimi opisi, državo, krajem in stabilnimi povezavami; en HTTP-zahtevek |
| IZS – Borza dela | Uradni seznam in posamezne podrobnosti prek istega HTTP-vmesnika, ki ga uporablja javno pojavno okno; 17 razpisov z roki in preverjenimi opisi |
| Hidria | Uradni seznam s krajem in rokom; omejeni polni opisi posameznih razpisov prek HTTP |
| LTH Castings | Straničeni uradni seznam, filter države Slovenija ter izvirni polni opisi in neposredni URL-ji |
| Telkom d.o.o. | Javni HTML-seznam in polni opisi posameznih oglasov, brez brskalnika |
| PSE d.o.o. | Celotni razpis neposredno na javni karierni strani, brez dodatnega HTTP-opisa |
| Planet Labs, Wolt, Robinhood, Speechify, Outfit7, Plume, Teads, INFUSE | Dokumentiran javni Greenhouse Job Board JSON; opisi in objavljeni datumi v enem zahtevku za delodajalca; pri Outfit7 še strukturirana polja `metadata` za primere s praznim HTML opisom |
| Aleph, TSMG, RWS TrainAI | Dokumentiran javni Lever Postings JSON s filtriranjem slovenske lokacije že na strani strežnika |
| Povio, D-ploy, Laundryheap, SOFMEDICA, Moneyhub | Javni Workable JSON z `details=true`, po en HTTP-zahtevek na delodajalca; izločitev tujih lokacij in združitev več krajev istega razpisa po `shortcode` |
| Sportradar, JYSK Slovenija, Bosch Group, Primark, Anton Paar, AbbVie, Coface, Konecranes, Frasers Group | Uradni javni SmartRecruiters Posting API s filtrom `country=si`, straničenjem in neposrednimi JSON opisi; največ trije zahtevki sočasno prek vseh podjetij in 14-dnevni predpomnilnik |
| XDS, Sunrise Robotics, Paradox, Axelera AI, n8n, Ruby Labs, SearchApi | Uradni Ashby Job Board JSON, en zahtevek vsebuje tudi celotno besedilo in neposredni URL; državo preverimo tudi v strukturiranem `addressCountry`, vključno s slovenskimi sekundarnimi lokacijami |
| Novartis, Sandoz, Akrapovič, RCS agencija, Palfinger, Unior, Minor Hotels, Arriva Slovenija, HRM rešitve, eVersum, Freudenberg, Litostroj Power, Viaduct, Kraken, Kolektor Sisteh, EY, SETCCE, Decathlon Slovenija, MAHLE, GitLab, Supabase, PostHog, Pivovarna Laško Union | Javni DelovnaMesta.si seznami posameznih podjetij in javni `JobPosting` JSON-LD; zajamemo samo povezave na preverjene izvirne domene, njihove poti in slovensko lokacijo oziroma izrecno dovoljeno državo prijave; opis predpomnimo za 14 dni, največ tri sočasne HTTP zahteve za vsa podjetja |
| Merkur zavarovalnica | Uradni javni Recruitee Careers Site API `/api/offers/`, en zahtevek za vse slovenske razpise s polnimi opisi, zahtevami, rokom in preverjenimi izvirnimi povezavami |

Vsi viri so preverjani ločeno. Če vir trenutno odpove, je označen z napako; en neuspešen vir ne izbriše oglasov drugih portalov. EURES je dodatni HTTP-uvoz z ločevanjem oglasov ZRSZ, preverjanjem lokacij in roka prijave. `EURES_HTTP_ENABLED=1` ga vključi v zbiralnik. Ker polni EURES-ov seznam zahteva več zahtevkov, si dva zaporedna 12-urna zagona lahko delita največ 20 ur star uspešen rezultat; potekle oglase izločimo.

Spodnji katalog nepovezanih virov in besedilo pod oglasi sta odstranjena iz uporabniškega vmesnika; zgodovina raziskav ostane v repozitoriju, metapodatki pa v obstoječem JSON izvozu. Neuspešen prvi HTTP poskus vira trajno ne izloči. V seznamu povezanih virov so imena klikljiva, posebej je prikazano število verjetno podvojenih oglasov. Za reproducibilno revizijo lokalnega `jobs.json` je na voljo `npm run audit:snapshot`.

**Paket osmih kariernih virov (26. 11. 2026):** Speechify, Outfit7, Plume in Teads uporabljajo Greenhouse, Povio, D-ploy, Laundryheap in SOFMEDICA pa Workable. Načrtovani strošek zajema je **osem dodatnih HTTP-zahtevkov na gradnjo** skupaj, brez odpiranja posameznih oglasov v brskalniku. Pri Outfit7 izločamo splošne baze kandidatov in tudi iz javnih `metadata` pridobimo opis, naloge, veščine, izkušnje, ugodnosti ter morebitni slovenski naziv oglasa. Pri Workable več lokacij istega razpisa ne ustvari dodatnih oglasov; vsi dejansko navedeni slovenski kraji sodelujejo v filtrih.

**Paket sedmih novih povezanih virov:** Sportradar, JYSK Slovenija, Bosch Group, Primark in Anton Paar uporabljajo SmartRecruiters; Moneyhub uporablja Workable; XDS Ashby. Pri SmartRecruiters pridobimo vse slovenske objave neposredno z `country=si`, za vsako novo objavo preberemo uradne podrobnosti in jih predpomnimo za 14 dni. CI uporablja zmanjšano omejitev `DETAIL_SMARTRECRUITERS_LIMIT`, produkcijski zajem pa privzeto lahko dopolni do 100 novih opisov na posamezen vir. Eksperimentalni modul `source/novartis-workday.js` zna iz javnega Workday CXS pridobiti slovenske oglase, vendar ga GitHub Actions blokira s 429. Zato je Novartis od naslednjega paketa zajet **prek javnih objav JobPosting na DelovnaMesta.si**, brez zahtevkov na blokirani Workday API. Spletnih kartic ne odpiramo v brskalniku.

**Naslednji paket sedmih programskih virov:** Sunrise Robotics, Paradox in Axelera AI uporabljajo Ashby, AbbVie, Coface in Konecranes SmartRecruiters ter RWS TrainAI Lever. Posebej preverimo `address.postalAddress.addressCountry` in slovenske sekundarne lokacije, ker Ashby pri kandidatih za Slovenijo v kratkem polju `location` pogosto pokaže samo »CET +/- 3« ali primarno tujo pisarno. Za Slovenijo ne kopiramo vseh tujih lokacij. SmartRecruiters izloči splošne prijave, kot je »Send us your CV«, še pred zahtevki za opis. Sedem delodajalcev potrebuje sedem osnovnih seznamov in zgolj SmartRecruiters še omejene dodatne opise; popolne podatke predpomnimo po obstoječem postopku. LILT ostaja nepovezan zaradi več kot 4 MB velikega svetovnega izvoza za eno slovensko pozicijo.

**Pet izvirnih slovenskih virov:** IZS, Hidria, LTH Castings, Telkom d.o.o. in PSE d.o.o. se zajemajo iz javnih HTML oziroma omejenih HTTP odgovorov, brez fizičnega odpiranja razpisov. Seznami in podrobnosti se preverijo s samostojnimi parserji ter testi. IZS je edini med petimi, ki ob uporabi njihove strani podrobnosti kaže v pojavnem oknu; zato je povezava na izvirni seznam `?id=` in DeloRadar sam prikaže preverjen polni opis. Pri LTH in Hidrii preverimo rok prijave in ne zajamemo tujih krajev oziroma splošnih prijav. Preostali nepovezani kandidati so v javnem katalogu z razlogi za odlog.

**Paket devetih novih povezanih virov (26. 11. 2026):** Merkur zavarovalnica, SearchApi, INFUSE, eVersum, Freudenberg, Litostroj Power, Viaduct, Kraken in Kolektor Sisteh. Merkurjev Recruitee JSON, Ashby SearchApi in Greenhouse INFUSE vrnejo polne podatke že z enim zahtevkom na delodajalca. Preostalih šest podjetij je povezanih izključno prek javnih `JobPosting` shem s preverjeno izvirno domeno in državo Slovenija; nobenih razpisov fizično ne odpiramo z brskalnikom. Dvojnikov ne brišemo, ker želi uporabnik izvoziti vse izvirne zapise.

**Naslednji paket devetih slovenskih in mednarodnih delodajalcev (27. 11. 2026):** EY, SETCCE, Decathlon Slovenija, MAHLE, GitLab, Supabase, PostHog, Pivovarna Laško Union in Frasers Group. Slednji uporablja uradni SmartRecruiters Posting API z državno omejitvijo `country=si`. Preostali imajo javne `JobPosting` na preverjenem posrednem slovenskem indeksu in originalne povezave na ustrezne uradne karierne domene; pri deljenih domenah `jobs.ashbyhq.com`, `job-boards.greenhouse.io` in `www.careers-page.com` preverimo tudi točno pot delodajalca, ne samo domeno. GitLab in Supabase imata velika svetovna uradna izvoza, a le po štiri slovensko primerna javna razpisa; posredni pregled teh štirih je manj obremenjujoč. Pri mednarodnih oddaljenih zaposlitvah sprejmemo le izrecno slovensko državo kandidature. Celotne opise shranimo brez osebnih kontaktov; ponovni dostop do podrobnosti je praviloma potreben šele po 14 dneh.

**SPAR – pripravljen programski uvoz, vendar trenutno nepovezan:** uradne javne HTML strani vseh devetih regij trgovin in treh dodatnih kategorij so lokalno vrnile 61 izvirnih povezav, od katerih je bilo 58 aktivnih z bogatimi opisi. `source/spar.js` omogoča omejene neposredne HTTP zahtevke, 14-dnevni predpomnilnik, roke, naloge in pogoje. GitHub Actions je 26. 11. 2026 ta uradni vir znova zavrnil s **HTTP 403** (PR #42), zato bi njegov priklop ustavil tudi objavo ostalih virov. Dokler ne deluje uraden javni izvoz tudi na GitHubovem izvajalniku, SPAR ostane izključen iz povezanih virov **in iz javnega seznama aktivnih kandidatov**; njegove lokalno pridobljene objave niso vključene v objavljeni JSON.

**LinkedIn Jobs prek DelovnaMesta.si (26. 11. 2026):** ker LinkedInov partnerjev Job Posting API ni odprta iskalna zbirka in je LinkedInova `/jobs-guest/` izključena v robots.txt, ne pošiljamo zahtevkov na LinkedIn in ne uporabljamo njegovega notranjega API-ja. Posredni slovenski zbirnik DelovnaMesta.si objavlja javni `sitemap.xml` in na posameznih javnih HTML naslovih `JobPosting` JSON-LD. Iz njegovega URL-ja preberemo **samo dejansko potrjene oglase, katerih izvirni URL vodi na LinkedIn `/jobs/view/<ID>`** in strukturirana lokacija potrjuje Slovenijo. V JSON shranimo izvirno LinkedIn povezavo, preverjen opis, podjetje, datum in druge javne podatke ter `viaUrl` za sledljivost. Drugih virov v istem zbirniku ne štejemo za LinkedIn. Nobenih zahtevkov ne pošiljamo na izključeno pot `/api/` posrednika. `LINKEDIN_DM_SCAN_LIMIT` omeji novi pregled na 480 javnih strani na produkcijski zajem oziroma 48 ob preverjanju PR; po treh sočasnih zahtevkih s premori in po prejšnjem posnetku predpomni tudi preverjene oglase drugih virov, da jih ne odpira znova. V stanju povezav je jasno prikazan napredek pregleda kandidatov, da delni zajem ni prikazan kot popoln.

Careerjet: ker pretežno povezuje oglase izvornih portalov, ga po dogovoru **ne prednostno vključujemo**. Javni seznam pri programskem HTTP-zahtevku vrne preverjanje prometa, običajna pot `/rss` ne obstaja, uradni `robots.txt` pa izključuje iskalni RSS-vmesnik. V rezervi ostaja preizkušena integracija `source/careerjet-data-api.js` z uradnim podatkovnim API-jem, če bi se pokazali res novi, unikatni oglasi; ključa trenutno nimamo in porabe ne sprožamo.

## Naslednji možni viri (še ne uvažamo)

- **HOFER Slovenija:** uradni `/rest/jobs/search` omogoča JSON poizvedbe brez brskalnika, a je 26. 11. 2026 vrnil `jobs: []`; ob praznem seznamu vira ne prikazujemo kot aktivnega.
- **Pošta Slovenije:** uradna stran zaposlitve usmerja v SAP SuccessFactors, kjer je treba še prepoznati zanesljiv strojno berljiv seznam slovenskih razpisov.
- **Bolha Zaposlitve:** prek HTTP smo pregledali 72 strani oziroma 1.728 različnih oglasov. Med 198 kandidati po nazivu ni bilo nobene potrjene registrske številke `IE`, ki bi rešila manjkajoče povezave ZRSZ. Pred priklopom je treba dokazati dodatne, res unikatne oglase in preveriti podvajanje z ZRSZ.
- **Delaj.si:** `/oglasi/feed/` vsebuje tudi tuje oglasne vire, običajni `/feed/` pa je RSS blogovskih objav, ne razpisov. Brez ustreznega slovenskega filtriranega izvornega podatkovnega kanala ne dodajamo nepreverjenih oglasov.
- **Zaposlitev.net:** naveden med portali v EURES-ovem pregledu slovenskega trga dela, toda ob preverjanju je HTTP vrnil 503. Za zdaj ga ne prištevamo med delujoče vire.
- **Careerjet:** brez podatkovnega ključa ali posredovanega izvoznega vira ni potrjenega samodejnega zajema. Izvorne oglase, ki jih že vračajo drugi povezani portali, DeloRadar prikazuje pri njihovem dejanskem izdajatelju.

## Podatki in prikaz

- Filtri: vir, regija, kraj, področje, delodajalec, čas, status in zaznamki; deluje združevanje verjetnih dvojnikov brez izgube izvornih zapisov.
- Varnostna presoja dvojnikov: enak normaliziran naziv, delodajalec in kraj; pri dveh objavah datum lahko manjka največ enemu, nikoli obema. Različni roki, dvoumne skupine treh oglasov in nepotrjeni ZRSZ ostanejo ločeni. Virov ne odstranjujemo na podlagi enega samega posnetka.
- Klik na naziv odpre podrobnosti z opisom, nalogami, pogoji, vrsto zaposlitve, roki in drugimi razpoložljivimi podatki. Izvorni HTML pretvorimo v varno besedilo.
- Vsak oglas ima deljivo povezavo `?oglas=<ID>`, ki odpre natanko njegov opis. Pri ZRSZ brez potrjenega `idp` sta v vrstici ločeno označena opis v DeloRadarju (`▣`) in iskanje na ZRSZ (`↗`); iskalna povezava ni predstavljena kot neposredni oglas.
- Dva JSON-izvoza neposredno na strani: filtrirani prikaz in vsi izvorni oglasi. Datoteka se ustvari in prenese **samo ob kliku ustreznega gumba**; neznana polja ostanejo neznana.
- Osebne oznake ter filtri se za zdaj hranijo samo v lokalnem pomnilniku brskalnika (`localStorage`). Ne sinhronizirajo se med napravami.
- ZRSZ-jeva upravna enota ni nujno natančen kraj dela, zato jo označimo kot `UE ...`. Ne ustvarjamo izmišljenih občin ali delovnih naslovov.

Običajni dopolnilni opis se brez nepotrebnih ponovitev prevzame iz prejšnjega veljavnega posnetka. Po 14 dneh ga poskusimo osvežiti, po 30 dneh pa zastarelega opisa ne uporabimo. Število zahtevkov na zajem je omejljivo z `DETAIL_OPTIUS_LIMIT`, `DETAIL_KARIERA_LIMIT`, `DETAIL_MOJEDELO_LIMIT`, `DETAIL_ZAPOSLITEV_LIMIT` (0–500) ter `DETAIL_MANPOWER_LIMIT` (0–80). V GitHubovem urniku uporabljamo nižje dnevne omejitve za predvidljivo porabo izvajalnika.

## Lokalni zagon

Potrebujete Node.js 22 ali novejši.

```bash
npm ci
npm test
ZRSZ_OFFICIAL_HTTP_ENABLED=1 npm run build
```

Rezultat je `dist/index.html` in `dist/jobs.json`. Brez novega internetnega zajema je mogoče iz že ustvarjene datoteke zgraditi stran:

```bash
node scripts/build-site.mjs --fixture dist/jobs.json
```

Ročni pilot, ki ne objavlja ničesar in uporablja izključno HTTP:

```bash
npm run probe:portals -- --sources=zrsz --limit=3
```

Podobno sta na voljo `--sources=eures` in `--sources=careerjet`. Ločeni `.github/workflows/portal-pilot.yml` je ročen preizkus ZRSZ HTTP brez objave; nima urnika.

## GitHub Actions in objava

**Samodejni celotni zajem poteka vsakih 12 ur**, ob 05:17 in 17:17 UTC (pozimi ob 06:17 in 18:17, poleti ob 07:17 in 19:17 po slovenskem času). GitHub lahko zagon zamakne. Dodatni ročni zajem je na voljo z `workflow_dispatch` → `full` ali oznako `[capture:full]` v novem commitu na `main`; najprej zajame vse vire z največ 10 sočasnimi opravili, na koncu neuspešne enkrat ponovi zaporedno (razen zavrnitev dostopa in omejitev zahtevkov). Uspešni viri se objavijo tudi ob izpadu drugih. Za neuspešne se ohranijo zadnji veljavni oglasi, označeni kot neosveženi. Če ni nobenega svežega oglasa ali pri delnem zajemu manjka veljaven predhodni posnetek, je objava ustavljena. Strogi način `DELORADAR_REQUIRE_ALL_SOURCES=1` ostane na voljo za diagnostiko. JSON vsebuje statistiko ponovitev, zaporednih izpadov, zadnjega uspeha in konservativni pregled prekrivanja; samodejnega brisanja virov ni.

Na običajnem `push` v `main` brez izrecne oznake zajema se objavi **samo spremenjeni videz** z nespremenjenim zadnjim javnim `jobs.json`: to pomeni **nič zahtevkov zaposlitvenim portalom**. Izrecno označeni commiti `[import:mjob]`, `[import:krka]`, `[import:telekom]`, `[import:a1]`, `[import:petrol]` ali `[import:t2]` izvedejo ciljni zajem samo označenega vira; vsi ostali ostanejo nedotaknjeni. Ročni `workflow_dispatch` ima zaradi previdnosti privzeto izbran `ui` in ponuja tri načine:

- `ui`: enako, samo videz, brez obiskov portalov.
- `incremental`, `source_id=mjob`, `mjob_limit=12`: prenese zadnji javni posnetek in uradni Mjob sitemap, nato zaporedno preveri največ 12 Mjob podrobnosti.
- `incremental`, `source_id=krka`: prenese zadnji javni posnetek in uradno javno Krkino karierno stran z anonimno konfiguracijo ter najmanj 10 sekund pozneje omejen seznam na javnem iskalnem vmesniku; vseh 17 kandidatov (od teh dve splošni prijavi, ki ju izločimo) je v enem podatkovnem odgovoru, brez posamičnih zahtevkov za opise. **Drugih povezanih virov ne osveži.**
- `incremental`, `source_id=telekom`: prenese zadnji javni posnetek ter preveri samo uradni javni seznam Telekoma Slovenije in največ 20 neposrednih razpisov z vsaj 400 ms premora. Ob preverjanju 27. novembra so bili trije aktivni oglasi, od katerih sta dva izrecno za Maribor; **drugih virov ne obišče**.
- `incremental`, `source_id=a1`: preveri javni bralni seznam A1 Slovenija (`a1-group/v1/filter-jobs`, kot ga uporablja njihova karierna stran), največ tri strani in 20 slovenskih uradnih oglasov z vsaj 500 ms razmika. Ob preverjanju 27. novembra sta dva izvirna razpisa (Ljubljana in Koper); štiri razpise drugih podjetij skupine in eno splošno prijavo izločimo. **Preostalih povezanih virov ne obišče.**
- `incremental`, `source_id=petrol`: preveri uradni Petrolov seznam in največ 60 neposredno povezanih uradnih oglasov z vsaj 600 ms razmika. Zavrnitve, preusmeritve in neveljavni podatki ustavijo objavo; **ne obišče nobenega drugega vira**.
- `incremental`, `source_id=t2`: preveri samo uradni T-2 seznam in največ 20 njegovih neposrednih razpisov, zaporedno z vsaj 500 ms premora. Pridobi naslov, izvirni opis, dejanski kraj in morebitni rok; **drugih virov ne obišče**.
- `full`: odporen celotni zajem, s 8 dodatnimi Mjob podrobnostmi na zagon in enim Krkinim javnim seznamom. Uporablja enako logiko kot redni 12-urni zajem.

Mjob je obsežen javni vir s približno 1.844 kandidatnimi povezavami; z enim ciljnim zagonom ni pregledan v celoti. `jobs.json` zato vsebuje `discovery.mjob.checkedAt` in napredek `sources[].mjob`, javna stran pa opozarja na nepopoln pregled. Ne uporabljamo prijave, skritih API-jev ali zaobidenih omejitev; ob zavrnitvi dostopa prekinemo objavo. Za ročno lokalno preverjanje brez spremembe drugih virov: `MJOB_NEW_LIMIT=3 npm run build:incremental`. GitHub Actions se **ne izvajajo** zaradi lokalnih sprememb, preden jih namerno vključimo v `main`.

Krka (`source/krka.js`) uporablja izključno anonimni javni karierni vir `krka.csod.com` in javno iskanje `rec-job-search/external/jobs`; ne uporablja zasebnega Recruiting API-ja ali uporabniških računov. `robots.txt` zahteva `Crawl-delay: 10`, zato so med zahtevki 10-sekundni presledki. Uradna stran posreduje izvirne ID-je, slovenske kraje (ali zgolj državo), opis in rok; `postingEffectiveDate` ni nujno dejanski datum prve objave in ga zato ne predstavljamo kot datum objave. Splošne baze kandidatov in potekle razpise izločimo. Ob nepopolnem straničenju, zavrnitvi ali čudni konfiguraciji objavo ustavimo. Posamezne izvorne oglase ohranimo tudi ob prekrivanju z Optiusom; možne dvojnike označimo reverzibilno.

Telekom Slovenije (`source/telekom.js`) uporablja javni HTML SAP SuccessFactors z uradnim `JobPosting` označevanjem, izvirnimi URL-ji, opisom in datumom roka. `robots.txt` dovoljuje javni seznam in razpise, poti za prijave ter servisne vmesnike pa izključuje; teh ne obiskujemo. Ne ponavljamo celotnega osveževanja drugih portalov. V glavi prikazujemo le datum zadnjega **celotnega** zajema in predvideni naslednji celotni zajem, ne časov ciljnih nadgradenj. Careerjet kot pretežno podvojeni agregator ni prikazan v javnem seznamu nepovezanih kandidatov.

A1 Slovenija (`source/a1.js`) objavlja javni WordPress REST odgovor za seznam del, iz katerega njena lastna stran gradi zaposlitvene kartice. Vsak izvirni oglas ima še javni `JobPosting` JSON-LD s polnim opisom in datumoma. Izločimo družbe iz tujine in generične prijave ter ne obiskujemo prijavnih obrazcev. Rok izrecno naveden v besedilu je zaradi enodnevnega odstopanja prednosten pred `validThrough`; 403/429, neujemanje lokacije, podvojen ID ali nepopolno straničenje ustavijo objavo.

Petrol (`source/petrol.js`) uporablja samo uradni javni seznam in razpise na `www.petrol.eu`, izključno neposredne `https` povezave. Prebere javni `JobPosting`, kadar je na voljo, sicer le jasno označene razdelke vidnega uradnega HTML oglasa. Zajema vljudno, zaporedno in brez obrazcev za prijavo. Če Petrol vrne preusmeritev na nezanesljiv HTTP naslov, zavrnitev ali nepopoln opis, zadnja javna objava ostane nedotaknjena.

T-2 (`source/t2.js`) zajema samo uradno stran »Zaposlujemo« in neposredne objavljene podrobnosti. Ob zadnjem javnem preverjanju je bil tam aktiven razpis za inženirja IT-sistemov v Mariboru. Nedosegljiv seznam, zavrnitev ali manjkajoč celoten opis zaustavi ciljno objavo. Blokirani ali prazni SPAR, HOFER, Zaposlitev.net in Iskra niso več prikazani v javnem katalogu nepovezanih kandidatov; to **ne** pomeni, da so povezani.

GitHub Pages in objavljeni `jobs.json` sta tehnično javna; pred morebitno nadaljnjo objavo je treba preveriti obseg prikazanih vsebin in želeni način zasebnega dostopa. DeloRadar ne pošilja prijav na delovna mesta in ne zbira osebnih podatkov prijaviteljev.

## Operativni zajem

Ročni celotni zajem se sproži z namenskim commit sporočilom `[capture:full]`; ta sprememba dokumentacije je sprožila en celotni zajem po odpravi napake testov.

Ciljni EURES uvoz se sproži z oznako `[import:eures]` v sporočilu commita. Uvozi samo EURES, ohrani druge vire in čas zadnjega celotnega zajema; začasne HTTP 5xx in omrežne časovne prekoračitve ponovi največ trikrat z omejenim eksponentnim premorom. Zavrnitev dostopa in HTTP 429 se ne ponavljata.

Ciljni Manpower uvoz se sproži z oznako `[import:manpower]`. Osveži samo Manpower in na en zagon preveri največ 80 podrobnosti; ponovitev nadaljuje preostale oglase iz svežega posnetka, primerjava datumov uporablja isti koledarski dan, drugi viri in čas zadnjega celotnega zajema pa ostanejo nespremenjeni.

Ciljni Mjob uvoz se sproži z oznako `[import:mjob]`. Na en zagon preveri do 80 podrobnosti zaporedno z 450 ms premora, uravnoteženo med najnovejšimi neobdelanimi in najstarejšimi čakajočimi oglasi; ostali viri in čas zadnjega celotnega zajema ostanejo nespremenjeni.

Ciljna ZRSZ verifikacija se sproži z oznako `[verify:zrsz]`. Na en zagon preveri največ 100 uradnih kandidatnih povezav zaporedno z 1 s premora; zabeleži zadnji paket in preostalo čakalno vrsto v podrobnostih zajema, ostale vire in čas zadnjega celotnega zajema pa ohrani.

Omejena diagnostika problematičnih virov se sproži z oznako `[probe:sources]`; preveri javne HTTP odzive Agado, T-2, EURES, Manpower in Novartis brez prijave, brskalnika ali spreminjanja podatkov.
