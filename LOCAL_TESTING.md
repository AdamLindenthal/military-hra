# Lokální testování

Tento postup ověřuje produkční build PWA, offline spuštění a bezpečnou aktualizaci mezi dvěma buildy. Pro běžnou kontrolu hry bez Service Workeru stačí zdrojový server, ale PWA scénáře vždy testuj z `dist/`.

## Co je potřeba

- Node.js s `npm`;
- Python 3 nebo jiný jednoduchý statický HTTP server;
- Chrome nebo jiný Chromium browser;
- dvě okna terminálu pro update test.

Projekt nemá balíčkové závislosti, takže není potřeba spouštět `npm install`.

> Neotvírej `index.html` přes `file://`. Service Worker potřebuje HTTP origin. Pro lokální vývoj je vhodné `http://127.0.0.1`.

## 1. Kontrola zdrojů a produkční build

V kořeni projektu spusť:

```bash
npm run check
BUILD_ID=local-smoke-001 npm run build
npm run verify
```

Očekávaný výsledek:

- všechny tři příkazy skončí bez chyby;
- vznikne adresář `dist/`;
- build vypíše `Built local-smoke-001`;
- verifikace zkontroluje content hashe, odkazy a Service Worker precache.

`dist/` je generovaný a ignorovaný Gitem. Neupravuj soubory v něm ručně; změny dělej ve zdrojových souborech a build spusť znovu.

## 2. Spuštění na čistém lokálním originu

Vyber port, který pro tuto hru ještě nebyl použit, například `48741`:

```bash
python3 -m http.server 48741 --directory dist
```

Otevři:

```text
http://127.0.0.1:48741/
```

Port je součást browser originu. Nový port proto poskytne čistou registraci Service Workeru bez zásahu do cache jiné lokální verze.

Na úvodní obrazovce ověř:

- zobrazí se cvičiště, vozidlo, HUD a tlačítko `IMPULS`;
- layout je v landscape bez posuvníků;
- podrž `PRO RODIČE · PODRŽET` přibližně 1,5 sekundy;
- diagnostika ukáže build `local-smoke-001`;
- `Offline režim` se po instalaci workeru změní na `Aktivní`;
- v browser konzoli nejsou chyby ani varování.

Pokud diagnostika krátce ukazuje `Připravuje se`, počkej několik sekund nebo stránku jednou obnov.

## 3. Herní smoke test

Spusť hlídku a ověř:

- první UAV se objeví a pohybuje se;
- přímé klepnutí na UAV vyšle modrý impuls;
- velké tlačítko `IMPULS` zasáhne pouze viditelný UAV;
- minutí nemá penalizaci;
- zvuk a omezení pohybu lze vypnout a znovu zapnout;
- skóre postupuje od `0 / 10` do `10 / 10`;
- poslední UAV dokončí bezpečné klesání;
- objeví se `HLÍDKA HOTOVÁ` a tlačítko pro novou hlídku;
- v průběhu nejsou exploze, oheň, trosky ani failure state.

Pro kontrolu tabletového rozložení nastav v responsivním režimu browseru viewport `1280 × 800`. Při portrait rozložení, například `800 × 1280`, se má zobrazit výzva k otočení tabletu.

## 4. Offline reload

Nejprve v rodičovské diagnostice ověř `Offline režim: Aktivní`. Potom:

1. v terminálu zastav server pomocí `Ctrl+C`;
2. obnov stránku se stejnou adresou `http://127.0.0.1:48741/`;
3. ověř, že se z cache načte úvodní obrazovka buildu `local-smoke-001`;
4. spusť krátkou hlídku a ověř, že se načetly všechny tři bitmapové assety;
5. spusť server znovu stejným příkazem a stránku obnov.

Pole `Připojení` používá browserový stav zařízení. Pokud zastavíš jen lokální server, ale počítač zůstane připojený k síti, může stále správně ukazovat `Online`; rozhodující je, že hra po reloadu funguje bez serveru.

## 5. Aktualizace na úvodní obrazovce

Server nech běžet na stejném portu. V druhém terminálu vytvoř nový build:

```bash
BUILD_ID=local-smoke-002 npm run build
npm run verify
```

Během krátkého přepisování `dist/` neobnovuj stránku. Potom v původním tabu:

1. otevři rodičovskou diagnostiku;
2. stiskni `ZKONTROLOVAT AKTUALIZACI`;
3. zavři diagnostiku;
4. ověř nabídku `NOVÁ VERZE JE PŘIPRAVENA`;
5. stiskni `AKTUALIZOVAT`;
6. ověř automatický reload a build `local-smoke-002` v diagnostice.

Pro update test musí zůstat stejný protokol, host i port. Změna portu by vytvořila jiný origin a simulovala čistou instalaci, nikoli aktualizaci.

## 6. Aktualizace během rozehrané hlídky

Tento scénář ověřuje, že se dítěti hra nikdy neobnoví uprostřed mise.

1. Znovu připrav a načti build 001 na čistém portu:

   ```bash
   BUILD_ID=local-patrol-001 npm run build
   npm run verify
   python3 -m http.server 48742 --directory dist
   ```

2. Otevři `http://127.0.0.1:48742/`, počkej na aktivní offline režim a spusť hlídku.
3. Během hlídky vytvoř v druhém terminálu build 002:

   ```bash
   BUILD_ID=local-patrol-002 npm run build
   npm run verify
   ```

4. Otevři stejnou adresu v druhém tabu. Tím browser zkontroluje nový Service Worker.
5. V prvním tabu ověř, že hlídka pokračuje bez reloadu a bez nabídky překrývající hru.
6. Dokonči hlídku do `10 / 10`.
7. Teprve na obrazovce `HLÍDKA HOTOVÁ` se má objevit nabídka aktualizace.
8. Stiskni `AKTUALIZOVAT` a ověř build `local-patrol-002`.

Alternativně lze po nejméně pěti minutách přepnout rozehranou aplikaci do pozadí a zpět; kontrola při návratu do popředí je záměrně omezena, aby neprobíhala příliš často.

## 7. Nouzové vyčištění herní cache

Tento test prováděj pouze se spuštěným serverem:

1. otevři rodičovskou diagnostiku;
2. stiskni `VYČISTIT HERNÍ CACHE`;
3. ověř, že první stisk pouze zobrazí vysvětlení a potvrzovací tlačítko;
4. stiskni `POTVRDIT VYČIŠTĚNÍ`;
5. stránka se znovu načte ze sítě;
6. ověř správný build a znovu aktivní offline režim.

> Cache nečisti, když je server nedostupný. Tato nouzová akce záměrně odstraní offline kopii hry a pro její obnovení potřebuje síť.

Akce maže pouze Cache Storage položky s prefixem `feline-patrol-`. Nemaže browserová data jiných aplikací ani nastavení zařízení.

## 8. Záznam výsledků

Pro každý kandidátní build si poznamenej:

```text
Build:
Browser a verze:
Operační systém:
Viewport / zařízení:

[ ] npm run check
[ ] npm run verify
[ ] čistá instalace
[ ] herní průchod 10 / 10
[ ] offline reload
[ ] update v menu
[ ] žádný reload během hlídky
[ ] update po dokončení hlídky
[ ] potvrzené vyčištění cache
[ ] bez chyb v konzoli

Poznámky:
```

## Časté problémy

### Zobrazuje se starý build

- ověř build číslo v rodičovské diagnostice;
- spusť `npm run verify`;
- pro čistý test použij dosud nepoužitý port;
- pro update test naopak zachovej původní port a spusť ruční kontrolu aktualizace.

### Nabídka aktualizace se během hlídky nezobrazuje

To je očekávané. Nabídka je záměrně odložena na menu nebo obrazovku `HLÍDKA HOTOVÁ`.

### Server hlásí `Address already in use`

Zvol jiný port, například `48743`, a použij stejné číslo také v URL.

### Offline reload nefunguje

- před zastavením serveru ověř `Offline režim: Aktivní`;
- testuj produkční `dist/`, ne `file://`;
- neměň během testu host ani port;
- zkontroluj browser konzoli a panel Application → Service Workers / Cache Storage.
