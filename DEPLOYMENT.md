# Build a nasazení

Podrobný postup pro clean install, offline reload a update mezi dvěma buildy je v [`LOCAL_TESTING.md`](./LOCAL_TESTING.md).

## Lokální produkční build

Projekt nemá runtime závislosti. Stačí aktuální Node.js:

```bash
npm run check
npm run build
npm run verify
python3 -m http.server 48731 --directory dist
```

Build vznikne v ignorovaném adresáři `dist/`. JavaScript, CSS, manifest a runtime assety dostanou content hash. `sw.js`, `index.html` a `build-info.json` jsou generované pro konkrétní build.

Proměnná `BUILD_ID` má při nasazení obsahovat Git commit SHA:

```bash
BUILD_ID="$(git rev-parse HEAD)" npm run build
```

Bez Gitu build použije lokální časový identifikátor.

Pro opakovatelné lokální testy vždy zadej vlastní `BUILD_ID`, například `local-smoke-001`. Při testu aktualizace musí druhý build použít jiné ID a stejný HTTP origin. Kompletní scénář popisuje [`LOCAL_TESTING.md`](./LOCAL_TESTING.md).

## GitHub Pages

Workflow [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) při pushi do `main`:

1. vytvoří `dist/` s `github.sha` jako build ID;
2. ověří syntaxi, odkazy, precache seznam a content hashe;
3. nahraje artifact a nasadí ho přes oficiální GitHub Pages actions.

V repozitáři je ještě nutné jednorázově otevřít **Settings → Pages** a jako **Source** zvolit **GitHub Actions**. Workflow lze spustit také ručně přes `workflow_dispatch`.

Všechny veřejné cesty zůstávají relativní, takže aplikace funguje i jako Project Page pod `/<repository>/`.

## Bezpečné aktualizace

- navigace používá síť jako první a při nedostupnosti serveru `index.html` z cache;
- hashované statické soubory používají cache jako první;
- nový Service Worker čeká a neaktivuje se automaticky uprostřed hlídky;
- nabídka aktualizace se ukáže pouze v menu nebo po dokončení mise;
- rodičovská diagnostika je dostupná podržením tlačítka **PRO RODIČE** na úvodní obrazovce;
- vyčištění cache vyžaduje samostatné potvrzení a maže pouze cache s prefixem `feline-patrol-`.
