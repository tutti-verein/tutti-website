# CLAUDE.md

Allgemeine Regeln (Git Flow, Merge-Art, Sprache, Commits, PRs, Issues, Inline-Doku) stehen im Repo
`engineering-handbook` und werden hier nicht wiederholt. Diese Datei beschreibt nur dieses Repo.

## Überblick

Website des Projekts Tutti (Repo `Tutti`, Apps in `tutti-ios` und `tutti-android`) mit
[Astro](https://astro.build) und [Starlight](https://starlight.astro.build), veröffentlicht auf GitHub Pages.
Ein Build enthält zwei Teile:

- **Projektseiten** unter `src/pages/`: Startseite, Funktionen, Apps, Selbst hosten, Neuigkeiten, Support,
  Impressum, Datenschutz (Website und Apps, auch Englisch). Eigenes Layout `src/layouts/Site.astro`.
- **Dokumentation** unter `/docs/` mit Starlight: Anleitungen, die hier geschrieben werden
  (`src/content/docs/docs/`), und die Referenz, die beim Build aus den Repos kommt (`sources.yaml`).

Aufbau, Phasen und offene Entscheidungen stehen in [docs/projektplan.md](docs/projektplan.md), der Gesamtplan für
Server, Apps, Website und Demo in Tutti unter `docs/veroeffentlichung.md`.

## Befehle

Node 22, npm. Alles läuft im Container, ohne Docker.

| Zweck | Befehl |
|---|---|
| Abhängigkeiten | `npm ci` |
| Referenz aus den Repos holen (GitHub, neuestes Release) | `npm run sync` |
| Referenz aus einem lokalen Checkout | `npm run sync -- --local server=../Tutti` |
| Referenz als Platzhalter (ohne Netz) | `npm run sync -- --offline` |
| Entwicklungsserver | `npm run dev` |
| Build nach `dist/` | `npm run build` |
| Unit-Tests der Skripte | `npm test` |
| ein einzelner Test | `node --test --test-name-pattern "<name>" test/<datei>.test.mjs` |
| Tests des gebauten Stands (nach dem Build) | `npm run test:site` |
| Freigabe der Rechtstexte prüfen | `npm run check:release` |
| alles wie in der CI | `sh scripts/verify.sh` |

- Kein Linter und kein Formatierer. Stil wie in den vorhandenen Dateien (zwei Leerzeichen, doppelte
  Anführungszeichen, Semikolon).
- `scripts/verify.sh` baut unter dem Unterpfad `/tutti-website/`, damit ein Link ohne Basis im Link-Test auffällt.
  `VERIFY_BASE_PATH=/` baut im Wurzelpfad. Mit `SYNC_LOCAL="server=<pfad>"` kommen echte Inhalte statt der Platzhalter.
- `npm run test:site` muss dieselben `BASE_PATH` und `SITE_URL` sehen wie der Build davor.
- Fixtures der Tests: `test/fixtures/repo/` ist ein kleines Repo mit README und `docs/`, gegen das die Tests der
  Übernahme laufen. Sie schreiben in eigene temporäre Ordner, nie in den Checkout.
- `npm run check:release` schlägt fehl, solange die Rechtstexte Entwürfe sind. Das ist gewollt.
- Ansehen im Browser: `npm run build`, dann `npx astro preview --port 4321`, Screenshots mit Playwright (hell und
  dunkel über `localStorage["starlight-theme"]`, Handy 390 px).

Agent des Repos: `tutti-website-content-editor` ändert Inhalte (Daten, Anleitungen, `sources.yaml`), ohne Layouts
umzubauen, und lässt `scripts/verify.sh` laufen. Inhaltliche Änderungen gehen an ihn.

## Architektur

### Inhalte aus Daten

- Texte und Listen der Projektseiten stehen in `src/data/*.yaml` (Kommentare Englisch, Inhalt Deutsch): `site.yaml`
  (Name, Links, Kontakt, Navigation, Fußzeile), `modules.yaml`, `features.yaml`, `apps.yaml`, `screenshots.yaml`, `faq.yaml`,
  `legal.yaml`. `src/lib/site-data.ts` liest sie mit zod-Schemas, ein Tippfehler bricht den Build ab.
- Tutti besteht aus Modulen. `modules.yaml` nennt sie in ihrer Reihenfolge (`available` oder `planned`, Symbol, Kurztext,
  `docs` = Überblicksseite des Dokumentationsbereichs). Jede Funktion in `features.yaml` und jeder Screenshot in
  `screenshots.yaml` trägt `module:` (Modul-Id oder `allgemein`), `site-data.ts` prüft das. Geplante Module haben nur
  ihren Kurztext, keine Funktionen und keine Screenshots, ohne Termine. `/funktionen/` baut daraus je veröffentlichtem
  Modul einen Abschnitt (`id` = Modul-Id, Komponente `FeatureModules.astro`), danach „Für alle Module“ und „In Planung“.
  Die Startseite zeigt alle Module als Kacheln und verlinkt die veröffentlichten auf `/funktionen/#<id>`.
- Die Apps haben bis zu ihrer Veröffentlichung (leere `url` in `apps.yaml`) keine Screenshots, weder auf der Startseite
  noch auf `/app/`. Handy-Screenshots zeigen die Web-Oberfläche im Browser und sagen das in Titel oder Beschreibung.
- Listen bleiben in der Reihenfolge der Datei. Content Collections sortieren alphabetisch, deshalb liest
  `site-data.ts` die YAML-Dateien selbst.
- `stage` in `site.yaml` ist die Entwicklungsstufe von Tutti (derzeit „Beta“, gleicher Wert wie `RELEASE_STAGE` im
  Repo `Tutti`). Startseite und „Selbst hosten“ zeigen sie, `label: ""` blendet beide Hinweise aus.
- Release-Notes auf „Neuigkeiten“ setzt `scripts/lib/release-notes.mjs` um (Listen, Zitate, Fett, Code, URLs,
  alles escapt). Ein Zitat erscheint als Hinweis, so etwa der Hinweis auf die Entwicklungsstufe aus `release.yaml`.
- Icons sind Namen aus dem Icon-Satz von Starlight (`Icon` aus `@astrojs/starlight/components`).

### Referenz aus den Repos

- `sources.yaml` legt fest, welche Seiten und Dateien aus welchem Repo kommen. Jeder Text liegt nur an einer Stelle:
  Was sich mit dem Code ändert (Konfiguration, Anmeldung, Rollen, API), bleibt im Repo und wird übernommen.
  Anleitungen für Vereine entstehen hier.
- `scripts/sync-sources.mjs` holt die Dateien vom neuesten Release auf GitHub (`api.github.com`,
  `raw.githubusercontent.com`), schneidet die genannten `## `-Abschnitte aus und schreibt:
  - Seiten nach `src/content/docs/docs/referenz/<key>/<to>/index.md` (die Adresse bleibt auch bei Seiten mit `area`)
  - Bilder und Dateien nach `public/generated/<key>/`
  - Stand und Release-Notes nach `src/data/generated/{sources,releases}.json`

  Alle drei sind von Git ausgeschlossen und werden bei jedem Lauf neu angelegt.
- Links zwischen übernommenen Dateien zeigen auf die Seiten der Website, Anker bleiben (GitHub-Slugs), alle
  anderen Links auf GitHub. Code-Blöcke und Inline-Code bleiben unverändert.
- Ist eine Quelle nicht erreichbar, entstehen Platzhalterseiten (`pagefind: false`), der Build läuft weiter. Die
  Sidebar baut `astro.config.mjs` aus `sources.yaml`, nicht aus den Dateien, deshalb bleibt sie gleich.
- Je Modul gibt es einen eigenen Bereich in der Dokumentation: Anleitungen unter `src/content/docs/docs/<modul>/` (mit
  `index.md` als Überblick, englisch unter `src/content/docs/en/docs/<modul>/`), in der Sidebar eine Gruppe je Modul
  (`moduleSidebars()` in `astro.config.mjs`, aus `src/data/modules.yaml`, Status `available`). Eine Seite in `sources.yaml` mit `area: <modul>` steht in dieser Gruppe
  statt in „Referenz“. So kommen die `## `-Abschnitte von `docs/funktionen.md` aus Tutti (Noten und Setlists + Import,
  Inventar, Organisation, Mitgliederverwaltung, Ausschuss, Buchhaltung) in ihre Modulbereiche, „Gruppen, Konten und Betrieb“ bleibt in der Referenz.
- Ein neues Repo (z. B. die Apps, sobald sie auf GitHub sind) bekommt einen Eintrag in `sources.yaml`, sonst nichts.
- Abschnittsnamen in `sources.yaml` müssen exakt den Überschriften im Repo entsprechen. Wird dort eine Überschrift
  umbenannt, schlägt die Übernahme fehl, und das Deployment bricht ab (`--strict`). Das trifft die ganze Quelle: Fehlt
  ein deutscher Abschnitt oder eine Datei aus `files` (z. B. ein Screenshot, den das Release noch nicht hat), liest die
  Übernahme die Quelle nicht und schreibt für alle Seiten Platzhalter. Ein fehlender englischer Abschnitt macht nur diese
  englische Seite zum Platzhalter. Ein Release von Tutti muss deshalb vor der Website erscheinen, wenn `sources.yaml`
  neue Abschnitte oder Dateien nennt.

### Sprachen (Deutsch und Englisch)

- Deutsch liegt an der Wurzel, Englisch unter `/en/`. Paare der Projektseiten stehen nur in
  `scripts/lib/i18n.mjs` (`PAGE_PAIRS`, `alternate(pfad, sprache)`): `/funktionen/` ↔ `/en/features/`, `/app/` ↔
  `/en/app/`, `/selbst-hosten/` ↔ `/en/self-hosting/`, `/neuigkeiten/` ↔ `/en/news/`, `/support/` ↔ `/en/support/`,
  `/impressum/` ↔ `/en/legal-notice/`, `/datenschutz/` ↔ `/en/privacy/`, `/datenschutz/app/` ↔ `/en/privacy/app/`.
  Die Dokumentation behält den Pfad (`/docs/x/` ↔ `/en/docs/x/`).
- `Site.astro` setzt für jede Seite mit gebautem Gegenstück `hreflang` (`de`, `en`, `x-default` = Deutsch), der Header zeigt
  den Sprachumschalter. Navigation und Fußzeile kommen aus `site.yaml` (deutsch) bzw. dessen Block `en:`
  (`siteText(lang)`). Links auf englische Projektseiten, die es noch nicht gibt, führen auf die deutsche Seite
  (`src/lib/pages.ts`), Umschalter und `hreflang` erscheinen erst, wenn beide Seiten gebaut werden.
- `modules.yaml`, `features.yaml`, `apps.yaml`, `screenshots.yaml`: je Eintrag optional `en:` mit den englischen Feldern, `localized(eintrag, lang)`
  fällt je Feld auf Deutsch zurück und stellt `docs` auf `/en/docs/…` um. `faq.yaml` hat `lang` je Eintrag.
  `test/data.test.mjs` verlangt eine englische Fassung je Eintrag.
- Starlight hat die Sprachen `root` (de) und `en`. Englische Anleitungen liegen unter `src/content/docs/en/docs/`, fehlt eine
  Seite, zeigt Starlight die deutsche mit Hinweis. Sidebar-Gruppen tragen `translations`.
- Referenz englisch: Quellen mit `english: true` in `sources.yaml` liefern je Seite eine englische Datei (`docs/X` wird
  `docs/en/X`, `en_from` nennt eine andere, `sections_en` die Überschriften). Titel stehen in `title_en`, Gruppen in `group_en`.
  Ausgabe nach `src/content/docs/en/docs/referenz/<key>/<to>/` (von Git ausgeschlossen), Links zwischen englischen Seiten zeigen
  auf `/en/docs/referenz/…`, Bilder und Dateien teilen sich `public/generated/`. Fehlt die englische Datei (noch kein Release
  mit `docs/en/`), entsteht eine Seite „Not translated yet“ mit Link auf die deutsche und nur eine Warnung, `--strict` bleibt
  grün (`english_missing` in `sources.json`). Dasselbe gilt, wenn die englische Datei da ist, aber nicht passt
  (Überschrift aus `sections_en` fehlt, Bild fehlt): nur diese englische Seite wird Platzhalter, die deutschen bleiben.

### Unterpfad und Links

- `SITE_URL` und `BASE_PATH` (`scripts/lib/site.mjs`) bestimmen die Adresse. Mit eigener Domain ist die Basis `/`,
  ohne sie `/tutti-website/`. Der Pages-Workflow übergibt beides aus `actions/configure-pages`.
- Astro 7 nutzt den Markdown-Prozessor Sätteri. `markdown.rehypePlugins` wirkt dort nicht. Das Plugin
  `src/plugins/base-links.mjs` setzt die Basis vor Links mit `/` in Markdown und ist über
  `satteri({ hastPlugins })` eingebunden.
- Komponenten in MDX (z. B. `LinkCard`) erreicht das Plugin nicht. Dort relative Links (`href="verein/"`).
- In `.astro`-Dateien laufen interne Links über `href()` aus `src/lib/site-data.ts` bzw. `withBase()`.

### Für Suchmaschinen und Sprachmodelle

- `src/integrations/llms.mjs` schreibt nach dem Build aus dem fertigen HTML jede Seite als Markdown
  (`/funktionen/` → `/funktionen.md`, Startseite `/index.md`), dazu `llms.txt` und `llms-full.txt`. Die Umwandlung
  steht in `scripts/lib/llms.mjs`. Neue Seiten kommen ohne weiteren Schritt dazu. Im Entwicklungsserver fehlen die Dateien.
- Den Link `rel="alternate" type="text/markdown"` setzen `src/layouts/Site.astro` (Prop `markdown`, aus für die
  Fehlerseite) und `src/route-data.ts` für die Dokumentation. Beide nutzen `markdownHref()`.
- JSON-LD baut `src/lib/structured-data.ts` aus den Daten (Startseite, Support), `robots.txt` kommt aus
  `src/pages/robots.txt.ts`. Übernommene Seiten bekommen ihre Beschreibung aus dem ersten Absatz (`summary()`).
- Der Site-Test verlangt je Seite Titel, Beschreibung, genau ein `h1`, Alt-Texte und keinen Link, der an einem Wort
  klebt. Astro verschluckt einen Zeilenumbruch zwischen Wort und Link, Text und Link stehen deshalb in einer Zeile.

### Erscheinungsbild

- Logo, App-Icon und Farben kommen aus dem Repo `Tutti` (`assets/icon/`, Farb-Tokens aus `theme.py`). Sie stehen
  als `--tutti-*` in `src/styles/tokens.css`. `starlight.css` ordnet ihnen die Variablen von Starlight zu, `site.css`
  gestaltet die Projektseiten.
- Hell und dunkel teilen sich den Schalter von Starlight (`localStorage["starlight-theme"]`, Attribut
  `data-theme`). Ohne Auswahl gilt die Einstellung des Systems.
- Keine Schriften von fremden Servern, es gilt die Systemschrift.

### Feste Adressen und Rechtstexte

- Die Adressen von Datenschutz (`/datenschutz/app/`, `/en/privacy/app/`) und Support (`/support/`, `/en/support/`)
  stehen in den Store-Einträgen der Apps. Sie ändern sich nie. Eine verschobene Seite bekommt eine Weiterleitung.
  `test/site/build.test.mjs` prüft sie.
- Rechtstexte nennen den Verantwortlichen aus `src/data/legal.yaml`. Diese Angaben trägt nur der Mensch ein. Bis
  dahin bleiben Platzhalter in `<…>`, die Seiten zeigen den Hinweis „Entwurf“.
- `approved: true` setzt nur der Mensch, nachdem er die Texte gelesen hat. Vorher bricht `scripts/check-release.mjs`
  das Deployment ab.
- Die Website lädt nichts von fremden Servern (keine CDN-Schriften, kein Tracking, keine eingebetteten Dienste,
  keine Cookies). Der Site-Test prüft das. So bleibt die Datenschutzerklärung kurz.
- Screenshots und Beispiele zeigen nur erfundene Vereine (Stadtkapelle Beispielstadt, Brassband Musterhausen).
- Store-Badges erst, wenn es einen Store-Link gibt (`apps.yaml`). Bis dahin Text-Knöpfe.
- `/setup/` und `.well-known` (App Links) warten auf die Entscheidung in Tutti #290.

## CI und Release

- `.forgejo/workflows/test.yml`: `scripts/verify.sh` für jeden PR und jeden Push auf `develop` (Image
  `node:22-bookworm`, Quellcode als Archiv über die API).
- `.forgejo/workflows/release.yml`: Tag und Forgejo-Release `YYYY.MM.N` bei jedem Push auf `main`.
- `.github/workflows/pages.yml`: läuft nur auf GitHub (Push-Mirror). Er läuft bei einem Push auf `main`, bei
  `repository_dispatch` vom Typ `source-released` und von Hand, nicht zeitgesteuert (Entscheidung 28.11.2026: nur
  bei Änderungen an der Website oder einem Release einer Quelle). Ablauf: Freigabe der Rechtstexte prüfen, Übernahme
  mit `--strict`, Build, Site-Test, Deployment. Beim Start von Hand lassen sich Platzhalter erlauben.
- Forgejo führt `.github/workflows/` nicht aus, solange `.forgejo/workflows/` existiert.

## Abweichungen von den Konventionen

- Kein SPDX-Header in den Dateien, weil die Lizenz der Website noch nicht festgelegt ist.
