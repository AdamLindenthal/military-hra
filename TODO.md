# Feline Drone Patrol — TODO

Tento soubor navazuje na současný vertical slice s jednou desetidronovou hlídkou. Pořadí níže je doporučené pořadí realizace. Garage, mapa, účty, reklamy, měny a další mise zůstávají mimo aktuální scope.

## P0 — před nasazením na GitHub Pages

### Spolehlivé aktualizace PWA

- [x] Nahradit současné jednotné `cache-first` chování: navigace a `index.html` mají používat `network-first` s offline fallbackem.
- [x] Verzovat JS, CSS a herní assety automaticky pomocí content hashe nebo Git commit SHA.
- [x] Odstranit ručně udržované `?v=4` a ruční číslo cache z několika souborů.
- [x] Zajistit, aby se `sw.js` změnil při každém novém buildu.
- [x] Registrovat Service Worker s `updateViaCache: "none"`.
- [x] Při spuštění a návratu aplikace do popředí zavolat `registration.update()` s rozumným omezením četnosti.
- [x] Detekovat připravenou novou verzi a zobrazit krátkou českou nabídku aktualizace.
- [x] Nikdy neobnovovat stránku uprostřed patrolní mise; aktualizaci použít na úvodní obrazovce nebo po dokončení hlídky.
- [x] Přidat viditelné číslo buildu do rodičovského nastavení / diagnostiky.
- [x] Přidat bezpečný nouzový mechanismus pro vyčištění pouze herních cache, například přes potvrzenou rodičovskou akci.
- [x] Lokálně ověřit čistou instalaci, aktualizaci otevřené PWA, ochranu rozehrané mise a offline reload po zastavení serveru.
- [ ] Ověřit aktualizaci po několika dnech offline a návrat z offline režimu na reálném GitHub Pages hostingu / tabletu.

### Test na fyzickém Android tabletu

- [ ] Otestovat instalaci z GitHub Pages v Android Chrome.
- [ ] Otestovat landscape fullscreen a návrat do hry po uspání tabletu.
- [ ] Ověřit stabilních alespoň 30 fps na běžném 8–11″ tabletu.
- [ ] Ověřit dotykové hitboxy, tlačítko `IMPULS`, zvuk a vibrace dětskou rukou.
- [ ] Ověřit první spuštění online a další spuštění zcela offline.
- [ ] Ověřit proces aktualizace bez ručního mazání dat Chrome.

## P1 — oživení současného vertical slice

### Méně statické obrněné vozidlo

- [x] Rozdělit vozidlo alespoň na korbu a věž / emitor, aby věž viditelně sledovala cíl.
- [x] Přidat velmi jemný chod motoru: nepravidelné chvění korby a antén, ne konstantní mechanické houpání.
- [x] Přidat reakci podvozku při vyslání impulzu a měkké vrácení do klidové polohy.
- [ ] Přidat drobný pohyb pásů nebo kol při krátkém popojetí na pozorovacím stanovišti; řízení vozidla zatím nezavádět.
- [x] Přidat občasné bliknutí pozičních světel a pohyb elektromagnetického emitoru.
- [x] Zachovat stabilní kameru a přesné míření; pohyb nesmí zhoršovat zásah dronu.
- [x] Respektovat přepínač omezení pohybu / jemného chvění.

### Skutečně přítomná kočičí posádka

- [~] Míca je v radiopanelu jako živý portrét ve stylu vnitřní kamery posádky (kreslený na canvasu, mrkání a reakce na řeč). Skutečný **bitmapový** portrét stále chybí — je potřeba vygenerovat `assets/mica.webp` a nahradit jím `drawMica()`.
- [ ] Nechat Mícu občas bezpečně vykouknout z poklopu pouze v klidových chvílích, nikdy během zásahu nebo přistávání UAV.
- [x] Přidat 3–5 velmi krátkých českých radiových reakcí, například `Dron na obzoru`, `Výborně` a `Zkusíme další`.
- [ ] Zachovat realistický, střídmý vzhled: kočka je člen posádky, ne terč ani velká dekorace nalepená na tanku.
- [x] Nedovolit míření na portrét ani kočku v poklopu; kočičí prvky budou mimo herní hit-test.
- [x] Nepřidávat další lidi ani zvířata do prostředí.

## P1 — jemná vzdělávací vrstva

Vzdělávání musí zůstat součástí hlídky, nikdy nesmí působit jako pracovní list, test nebo brána zastavující hru. Všechny funkce budou volitelné a nastavitelné rodičem. Chyba ve čtení nikdy nezpůsobí neúspěch, trest ani přerušení akce.

### Čtecí kartičky — první prototyp

- [x] Přidat rodičovský přepínač `Čtecí kartičky: zapnuto / vypnuto`.
- [x] Přidat rodičovskou obtížnost: `Slova`, `Krátké pokyny`, `Dva kroky`.
- [x] Před vybranými drony ukázat na 2–4 sekundy velkou krátkou českou kartičku.
- [x] Po skrytí kartičky ponechat malé tlačítko pro její zopakování.
- [ ] Připravit rozhraní pro namluvenou verzi kartičky; text musí fungovat i bez zvuku.
- [ ] Spojit správný dron s jedním zřejmým znakem: barva, symbol, výška nebo rychlost/trasa.
- [x] Po krátké prodlevě nabídnout správnému dronu jemný světelný obrys.
- [x] V rodičovském nastavení nabídnout nápovědu `Silná / Jemná / Vypnutá`.
- [x] Při označení jiného dronu nezobrazit chybu; dát přátelskou nápovědu a pokračovat ve hře.
- [x] Zajistit, že každou misi lze dokončit i bez čtení.
- [x] Používat velká písmena, vysoký kontrast a žádné dlouhé textové bloky.
- [ ] Opakovat malou, záměrně vybranou slovní zásobu napříč hlídkou.

#### Navržená posloupnost slov

- [x] Úroveň 1 — jednotlivá známá slova s ikonou: `DRON`, `TANK`, `KOČKA`.
- [ ] Úroveň 2 — popisné dvojice: `MODRÝ DRON`, `POMALÝ DRON`, `VYSOKO`.
- [ ] Úroveň 3 — krátké pokyny: `OZNAČ MODRÝ DRON`, `HLEDEJ TLAPKU`, `ZASTAV POMALÝ DRON`.
- [ ] Úroveň 4 — jednoduché dva kroky: `NAJDI HVĚZDU. PAK OZNAČ DRON.`

#### Herní a vizuální podpora kartiček

- [ ] Přidat čitelné barevné varianty UAV bez snížení jejich realistického vzhledu.
- [ ] Přidat jednoduché symboly vhodné pro čtení a hledání, například hvězdu nebo tlapku.
- [ ] Připravit vysokou, pomalou a běžnou trasu tak, aby byly rozdíly okamžitě pochopitelné.
- [x] Udržet maximálně dva aktivní drony a pro první čtecí úlohy používat pouze jeden.
- [ ] Zabránit tomu, aby barvoslepost znemožnila úkol; barvu vždy doplnit symbolem, trasou nebo obrysem.
- [x] Ověřit kartičky s českou diakritikou a čitelností při 1280 × 800.

### Rodičovské nastavení

- [x] Oddělit rodičovské nastavení od hlavní dětské obrazovky jednoduchou rodičovskou pojistkou.
- [x] Uložit nastavení pouze lokálně na zařízení.
- [~] Umožnit nastavit čtení, obtížnost, sílu nápovědy, zvuk, vibrace a omezení pohybu kamery. (Čtení, obtížnost, nápověda a život vozidla hotové; zvuk a vibrace zůstávají na HUD tlačítkách.)
- [x] Nepřidávat účet, analytiku ani vzdálený profil dítěte.

## P2 — Radio Check až po tabletovém testu

Radio Check se nesmí implementovat v prvním prototypu čtecích kartiček.

- [ ] Nejprve dokončit fyzický tabletový test čtecích kartiček.
- [ ] Navrhnout Radio Check jako zcela volitelnou aktivitu ovládanou rodičem nebo terapeutem.
- [ ] Nehodnotit správnost výslovnosti a netvrdit, že hra poskytuje klinicky platnou logopedickou zpětnou vazbu.
- [ ] Nezáviset na browser speech recognition; případné rozpoznání nepoužívat jako hodnocení dítěte.
- [ ] Nechat Mícu přehrát krátké cílové slovo nebo spojení, například `dron`, `tank`, `kočka`, `modrý dron`.
- [ ] Umožnit dítěti lokálně nahrát vlastní opakování a ihned si ho přehrát.
- [ ] Dát neutrální odměnu za pokus, nikdy verdikt `správně` nebo `špatně`.
- [ ] Uchovávat nahrávky pouze na zařízení a standardně je po aktivitě odstranit nebo ponechat podle výslovné rodičovské volby.
- [ ] Neodesílat žádný zvuk do cloudu.
- [ ] Export povolit pouze po explicitní rodičovské akci.
- [ ] Korektně zpracovat zamítnuté nebo nedostupné oprávnění mikrofonu; hlavní hra musí dál fungovat beze změny.
- [ ] Umožnit rodiči nebo logopedovi upravit seznam cílových slov.
- [ ] Připravit jasnou indikaci nahrávání a zastavení bez automatického spuštění mikrofonu.
- [ ] Otestovat oprávnění mikrofonu, přerušení nahrávání, uspání aplikace a lokální mazání záznamů na Android tabletu.

## Definition of done pro další iteraci

- [ ] PWA se po nasazení nového buildu spolehlivě aktualizuje bez mazání dat Chrome.
- [ ] Vozidlo působí živě, ale pohyb nenarušuje dotykové míření ani výkon.
- [ ] Míca je ve hře viditelně přítomná jako bezpečná členka posádky.
- [ ] Čtecí kartičky lze kompletně vypnout a mise je bez nich plně hratelná.
- [ ] První čtecí obtížnost funguje i dítěti, které pokyn nepřečte.
- [ ] Žádná vzdělávací interakce dítě nehodnotí, netrestá ani nezastavuje patrolu.
- [ ] Radio Check zůstává mimo první iteraci.
