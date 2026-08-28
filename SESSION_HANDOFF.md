# Feline Drone Patrol — session handoff

Aktualizováno: 2026-08-28 (druhá iterace: oživení vozidla, Míca, čtecí kartičky)

Tento dokument je vstupní kontext pro pokračování v nové session. Podrobný backlog je v [`TODO.md`](./TODO.md).

## Cíl projektu

Mobilní PWA hra pro Android tablet a dítě přibližně ve věku sedmi let. Hráč velí kočičí průzkumné jednotce a z bezpečného obrněného vozidla označuje neoznačené cvičné UAV neškodným modrým elektromagnetickým impulsem.

Zásadní obsahové hranice:

- žádní lidé ani živé cíle;
- kočka je přátelský člen posádky a nikdy není cíl;
- žádné exploze, oheň, trosky, krev, smrt ani `game over`;
- minutí není chyba a nemá penalizaci;
- bez reklam, účtů, chatu, analytiky, sběru dat a nákupů;
- realistický, klidný 3D-game vzhled, nikoli cartoon web game;
- tank nesmí být CSS nebo SVG artwork.

## Aktuální implementace

Projekt je samostatná vanilla HTML/CSS/JavaScript hra bez balíčkovacího systému a bez runtime závislostí. Rendering používá Canvas 2D jako lehké 2.5D řešení optimalizované pro tablet.

Hlavní soubory:

- `index.html` — herní obrazovka, HUD, úvodní a výsledkový modal;
- `styles.css` — tabletové rozhraní a responzivní landscape layout;
- `game.js` — herní smyčka, UAV, targeting, VFX, zvuk a mise;
- `manifest.webmanifest` — instalace PWA a landscape fullscreen;
- `sw.js` — zdrojová šablona offline Service Workeru s bezpečným update lifecycle;
- `scripts/build.mjs` — generuje fingerprintovaný produkční build do `dist/`;
- `scripts/verify-build.mjs` — ověřuje odkazy, hashe a precache seznam;
- `.github/workflows/pages.yml` — build a deployment na GitHub Pages;
- `DEPLOYMENT.md` — lokální a GitHub Pages postup;
- `LOCAL_TESTING.md` — reprodukovatelný clean install, offline, update a cache recovery test;
- `TODO.md` — prioritizovaný backlog;
- `assets/range.webp` — runtime pozadí cvičiště;
- `assets/tank.webp` — samostatný runtime sprite obrněného vozidla;
- `assets/units.webp` — atlas tří UAV;
- `assets/icons/` — PWA ikony.

PNG soubory v `assets/` jsou zdrojové originály vytvořených bitmap. Hra načítá optimalizované WebP varianty. Assety byly nově vygenerovány pro tento projekt, nikoli převzaty z cizího zdroje.

Původně zadaný referenční soubor `assets/cviciste.png` v pracovním adresáři nebyl přítomen. Nové pozadí proto sleduje slovně popsaný styl, ale nebylo možné provést přímé vizuální porovnání.

## Co je hratelné

- landscape scéna s realistickým cvičištěm;
- detailní pásové průzkumné vozidlo s modrým označovacím emitorem;
- tři typy UAV: quadcopter, fixed-wing mini UAV a ducted-fan UAV;
- střídání směru, výšky, rychlosti a sinusových tras;
- stíny UAV, náklon a jednoduché efekty vrtulí;
- přímé klepnutí na UAV s velkorysým hitboxem / aim assistem;
- alternativní velké tlačítko `IMPULS` s měkkým automatickým zaměřením pouze na viditelný UAV;
- modrý paprsek, kruhová vlna, elektrické částice a krátké blikání po zásahu;
- UAV po zásahu ztrácí stabilitu a klesá bez exploze;
- desetidronová mise s průběhem `0 / 10` až `10 / 10`;
- krátké české hlášky, průběžné odměny a závěr `Hlídka hotová`;
- žádné životy, penalizace, odpočet ani failure state;
- syntetické lokální zvuky přes Web Audio;
- přepínač zvuku a jemných vibrací / pohybu;
- portrait overlay žádající otočení tabletu na šířku;
- PWA manifest a offline precache.
- automaticky fingerprintovaný build, network-first navigace a bezpečné nabídnutí aktualizace mezi hlídkami;
- rodičovská diagnostika s číslem buildu, ruční kontrolou aktualizace a potvrzeným vyčištěním pouze herních cache.

## Provedené ověření

- `node --check game.js` prošel bez chyby.
- `node --check sw.js` prošel bez chyby.
- Vizuálně testováno v Chrome při viewportu 1280 × 800.
- Úvodní obrazovka, HUD, vozidlo, UAV i velké ovládací prvky byly zkontrolovány screenshotem.
- Mise byla automatizovaně dohrána až do `10 / 10`.
- Byla ověřena závěrečná obrazovka se zprávou `Hlídka hotová`, třemi hvězdami a opakováním mise.
- Při závěrečné kontrole nebyly v browser konzoli chyby ani varování.
- Bylo opraveno zamrznutí posledního UAV po otevření výsledku; režim `finishing` nyní nechává animaci doběhnout.
- Byla opravena chyba původního sprite atlasu, kdy výřez vozidla obsahoval část UAV; vozidlo má nyní samostatný transparentní asset.
- `npm run check`, produkční build a `npm run verify` procházejí.
- Lokálně byl ověřen čistý Service Worker install a offline reload po úplném zastavení HTTP serveru.
- Byl simulován deployment `test-build-001` → `test-build-002`: nová verze se nabídla v menu a aplikovala se na build 002.
- Stejná aktualizace během rozehrané mise nezpůsobila reload; build 001 zůstal aktivní až do `10 / 10` a nabídka se objevila teprve na obrazovce `Hlídka hotová`.
- Druhá iterace byla ověřena headless Chrome přes CDP: kartičky `DRON` / `TANK` / `KOČKA` se ukázaly, věž se viditelně vychýlila k dronu bez švu, paprsek vyšel z emitoru, mise doběhla na `10 / 10` a objevila se obrazovka `Hlídka hotová`.
- Vypnutí kartiček i `Život vozidla: klidné` v rodičovském nastavení bylo ověřeno včetně přežití nastavení přes reload.
- V konzoli nebyly žádné chyby ani varování.
- Rodičovská diagnostika zobrazuje build, připojení a aktivní offline režim; byla ověřena i samostatná potvrzovací fáze čištění cache.

Co zatím nebylo ověřeno:

- žádný test na fyzickém Android tabletu;
- žádné měření skutečného fps na slabším zařízení;
- žádný kompletní test instalace, vypnutí sítě a opětovného offline spuštění na fyzickém Android tabletu;
- přímý dotyk byl vizuálně kontrolován, ale automatizace měla při klikání do pohybujícího se Canvas cíle vysokou latenci; velké tlačítko `IMPULS` bylo použito pro celý průchod mise;
- haptika nebyla ověřena na skutečném Android zařízení.

## Aktualizace PWA — implementováno, zbývá tabletový test

Původní ruční cache `v4` byla nahrazena generovaným buildem:

- navigace je network-first s offline fallbackem;
- runtime soubory a assety používají content hash;
- cache i `sw.js` dostávají automatické build ID (v CI Git commit SHA);
- registrace používá `updateViaCache: "none"` a kontrolu při startu / návratu do popředí;
- čekající worker se aktivuje pouze po potvrzení na bezpečné obrazovce;
- rodičovská diagnostika zobrazuje build a dovoluje potvrzené smazání pouze herních cache.

Stále je nutné ověřit celý proces na skutečném Android tabletu a reálném GitHub Pages hostingu, hlavně aktualizaci po několika dnech offline.

## Co přibylo v této iteraci

Předchozí session dokončila pouze P0 (build pipeline, Service Worker update, oprava sprite). Hráč z toho nic neviděl. Tato iterace dodává viditelnou část všech tří P1 témat:

- **Vozidlo žije.** Věž a emitor se kreslí jako samostatné vrstvy nad korbou (`TURRET_SLICE`, `EMITTER_SLICE` v `game.js`) a sledují zaměřovač. Přibyl zpětný ráz při impulzu, nepravidelné chvění motoru, blikající poziční světla a nabíjecí záře emitoru. Paprsek nyní vychází ze skutečné pozice emitoru (`emitterPoint()`), ne z natvrdo zadaného bodu. Výchylky jsou záměrně malé (±4–9 px), takže hitbox dronu ani míření se nemění. Vše respektuje přepínač pohybu i nové nastavení `Život vozidla`.
- **Míca je vidět.** V radiopanelu je portrét velitelky vykreslený na canvasu jako obraz vnitřní kamery — mrká, kýve se a při hlášce se rámeček rozsvítí. Přibyly krátké české radiové reakce při kontaktu, zásahu, minutí i v klidu. Portrét je HTML prvek mimo herní canvas, takže na něj nelze mířit.
- **Čtecí kartičky, úroveň 1.** Při spawnu dronu se na 3,2 s ukáže velká kartička `DRON`, `TANK` nebo `KOČKA` s ikonou, pak zůstane malé tlačítko `↻ ČTI` pro zopakování. Po prodlevě se objeví jemný světelný obrys odpovídajícího objektu (dron / vozidlo / emitor u posádky). Kartičky nic nehodnotí, nezastavují hru a misi lze dokončit i bez čtení.
- **Rodičovské nastavení.** Obrazovka `PRO RODIČE` nově obsahuje čtecí kartičky, obtížnost, sílu nápovědy a život vozidla. Ukládá se pouze do `localStorage` (`feline-patrol-settings`), bez účtu a bez odesílání kamkoli.

Úrovně 2–4 čtení (`MODRÝ DRON`, `POMALÝ DRON`, dva kroky) zůstávají vypnuté v UI, protože vyžadují dva současně létající drony a přeladění obtížnosti.

### Otevřený bod: portrét Mícy

Zadání žádá **bitmapový** portrét. V `assets/` žádný kočičí asset není a v této session nebyl k dispozici generátor obrázků, takže Míca je zatím kreslená na canvasu ve stylu kamerového náhledu. Čte se jednoznačně jako kočka a k realistické scéně sedí, ale je to náhrada. Až vznikne `assets/mica.webp`, stačí ho načíst a nahradit jím tělo funkce `drawMica()`; okolní panel, mrkání ani hlášky se měnit nemusí.

## Potvrzené nové produktové požadavky

### Oživení vozidla

Vozidlo je vizuálně kvalitní, ale zatím statické kromě velmi jemného pohybu celého sprite. Další iterace má přidat oddělenou věž/emitor, sledování cíle, antény, reakci podvozku a případně krátké popojetí. Pohyb nesmí zhoršovat míření ani výkon.

### Viditelná kočičí posádka

V současnosti jsou kočky zastoupeny pouze tlapkou a textem `Velitelka Míca`. Další iterace má přidat skutečný bitmapový portrét Mícy v radiopanelu a případně krátké bezpečné vykouknutí z poklopu. Kočka musí zůstat mimo hit-test a nesmí být cíl.

### Jemná vzdělávací vrstva

V první vzdělávací iteraci implementovat pouze volitelné čtecí kartičky:

- velký český text na 2–4 sekundy;
- malý replay button a později namluvená verze;
- obtížnost volená rodičem: slova / krátké pokyny / dva kroky;
- cílový UAV rozlišený barvou, symbolem, výškou nebo rychlostí;
- po prodlevě volitelný jemný obrys správného cíle;
- úspěch musí být možný i bez přečtení;
- žádné označení čtenářské chyby, trest nebo zastavení hry;
- malá opakovaná slovní zásoba: `DRON`, `TANK`, `KOČKA`, `MODRÝ DRON`, `POMALÝ DRON`, `VYSOKO` a krátké příkazy;
- rodičovské nastavení je lokální a oddělené od dětského UI.

Radio Check neimplementovat v první verzi. Je odložen až po tabletovém testu. Nesmí hodnotit výslovnost, používat cloudový upload ani tvrdit klinickou správnost. Případná nahrávka musí zůstat lokální a mikrofon musí být zcela volitelný.

## Doporučené pořadí další práce

1. Inicializovat / připojit Git repozitář, pushnout na GitHub a v Pages zvolit zdroj GitHub Actions.
2. Otestovat instalaci, offline režim a update na fyzickém Android tabletu.
3. Rozdělit a animovat vozidlo bez změny základního ovládání.
4. Přidat portrét Mícy a krátké radiové reakce.
5. Navrhnout rodičovské nastavení.
6. Implementovat první úroveň volitelných čtecích kartiček.
7. Radio Check ponechat na pozdější samostatnou iteraci.

## Jak projekt lokálně spustit

Service Worker vyžaduje HTTP server; neotvírat `index.html` přímo přes `file://`.

Z kořene projektu:

```bash
python3 -m http.server 48731
```

Potom otevřít:

```text
http://127.0.0.1:48731/
```

Pro test produkčního fingerprintovaného buildu použít místo toho:

```bash
npm run build
npm run verify
python3 -m http.server 48731 --directory dist
```

Kompletní lokální testovací checklist včetně simulace dvou buildů je v [`LOCAL_TESTING.md`](./LOCAL_TESTING.md).

Při vývoji Service Workeru používat unikátní port nebo DevTools Application panel, protože na portu 4173 během předchozí session běžel jiný starý prototyp. Testovací server na portu 48731 byl na konci práce zastaven.

## Technické poznámky pro dalšího agenta

- Pracovní adresář při vytvoření projektu nebyl Git repozitář (`.git` chyběl).
- Nezavádět framework bez jasného důvodu; současný Canvas 2D runtime je malý a funguje bez sítě.
- Context7 byl použit pro kontrolu aktuálního Service Worker lifecycle a Phaser responsive/touch doporučení. Phaser nakonec nebyl přidán, protože pro tento vertical slice by byl zbytečně velkou runtime závislostí.
- Všechny cesty v PWA jsou relativní, což je vhodné pro GitHub Project Pages pod cestou `/<repository>/`.
- Neimplementovat Garage, mapu, účty, reklamy, měny ani více misí před dokončením a tabletovým testem současného vertical slice.
