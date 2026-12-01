# nominal.

**Type a first name, see its story in France since 1900.**
A one-page data visualisation of births per first name, built from the INSEE names file, in French and English.

**Live: [nominal.fyi](https://nominal.fyi)**. Try [Camille](https://nominal.fyi/?prenom=camille&lang=en) or [Dominique](https://nominal.fyi/?prenom=dominique&lang=en).

![Nominal page for the name Camille](docs/images/page.png)

## What it does

- **Search** with suggestions from the 2nd letter, ignoring accents, case, spaces and hyphens (`jean pierre` → Jean-Pierre).
- **One curve per sex, as published.** Pink for girls, blue for boys. If the data holds both sexes for a name, both curves are shown, however small one is, and a **Total** toggle appears.
- **A hook sentence and two big numbers**, computed from the data: a switch of sex (“Camille went from blue to pink in the 1970s”), a comeback, a recent name, or the peak year.
- **Shareable links** per name: `?prenom=camille&lang=en` opens that chart directly.
- **Share card**: a 1200×675 PNG drawn in the browser. On phones it goes to the native share sheet, elsewhere it downloads.
- **French / English** interface, independent from the data source.

![Share card for Camille](docs/images/card-camille.png)

## Data

| | |
|---|---|
| Source | INSEE, [*Fichier des prénoms – État civil*](https://www.insee.fr/fr/statistiques/8595130), edition of 16 July 2026 |
| Coverage | Births in France, 1900–2025 (Mayotte included from 2012) |
| Licence | [Licence Ouverte / Open Licence 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Reuse requires citing “Source : Insee” and the update date, which the page does |

**Faithfulness rules**

- No threshold or filtering of our own: what is in the file is what is drawn.
- INSEE rounds every count to the nearest 5.
- INSEE does not publish a name in the years it was too rare. Those years are **drawn as 0**, and the page says so under the chart.
- Spellings that differ only by accents or hyphens (Léa / Lea) stay distinct names, as in the source.

**What the 2026 file actually contains** (checked during data preparation): UTF-8 with CRLF line endings, a lowercase header `sexe;prenom;periode;valeur;rang`, names in upper case with accents (including `Ÿ`), counts from 5 to 53,380, and no aggregate rows such as `_PRENOMS_RARES` and no unknown years such as `XXXX`. Of 724,645 rows, **0 were excluded**. They make up 49,163 names in 353 data files (8.6 MB in all, the largest `ma.json` at 118 KB gzipped).

## How it works

```
INSEE zip ──► scripts/prepare-data ──► public/data/insee-fr/{meta.json, ca.json, …}
               (adapter + shards)        one small file per 2-letter prefix

browser ──► loads only the file for what you type ──► stats, sentence, SVG chart, canvas card
```

- `scripts/prepare-data/sources/insee-fr.ts`: parses the INSEE CSV into source-independent records.
- `scripts/prepare-data/build.ts`: groups records by name and splits them into shards.
- `src/lib/`: pure logic (normalisation, stats, hook sentence, search, URL state, data client), all unit-tested.
- `src/ui/`: the SVG chart (d3-scale and d3-shape only), the share card (canvas), the search combobox and the page.
- No UI framework: Vite and TypeScript.

## Commands

```bash
pnpm install
pnpm dev             # local server
pnpm test            # unit tests (Vitest)
pnpm coverage        # with an 80% gate on src/lib and scripts/prepare-data
pnpm test:e2e        # Playwright, desktop and mobile (first time: pnpm exec playwright install chromium)
pnpm build           # production build in dist/
pnpm prepare-data    # downloads the INSEE file into data-raw/ and regenerates public/data/
pnpm make-og         # regenerates public/og-image.png from scripts/og.html
```

**Environment variables** (build time, optional):

| Variable | Purpose |
|---|---|
| `VITE_SITE_URL` | Absolute site URL, used in the social preview tags (Twitter needs absolute image URLs) |
| `VITE_GOATCOUNTER_CODE` | [GoatCounter](https://www.goatcounter.com/) site code. Cookie-free visit counting plus a `share-card` event, sent as a pixel with the path only (the first name in the query string is never sent). Off when unset |

## Adding another country

1. Write an adapter in `scripts/prepare-data/sources/<source>.ts` that turns the raw file into `RawRecord[]` (`{ name, sex, year, count }`).
2. Run it through `buildShards` and write the output to `public/data/<source>/`, with a `meta.json` (`firstYear`, `lastYear`, label, URL, note key).
3. Add the source's data note to the FR and EN dictionaries in `src/i18n/`.

The page reads the source id from `src/config.ts` (`SOURCE_ID`). Interface language and data source are separate settings.

## Licence

Code under the [MIT licence](LICENSE). Data © INSEE, under the Licence Ouverte 2.0.
