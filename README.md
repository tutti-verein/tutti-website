# tutti-website

Website des Projekts Tutti, der selbst gehosteten Vereinsverwaltung für Musikvereine. Sie stellt Tutti und die
Apps vor, enthält die Dokumentation für Vereine und Betreiber und hält dauerhaft die Seiten bereit, die App-Stores
und Gesetz verlangen: Datenschutzerklärung der Apps, Support und Impressum.

Gebaut mit [Astro](https://astro.build) und [Starlight](https://starlight.astro.build), veröffentlicht auf
GitHub Pages. Die Website setzt keine Cookies, hat kein Tracking und lädt nichts von fremden Servern.

## Nutzung

| Bereich | Adresse | Inhalt |
|---|---|---|
| Projektseiten | `/`, `/funktionen/`, `/app/`, `/selbst-hosten/`, `/neuigkeiten/` | Vorstellung, Screenshots, Release-Notes |
| Dokumentation | `/docs/` | Anleitungen (Erste Schritte, Im Verein, Apps, Betrieb) und Referenz aus den Repos |
| Support | `/support/`, `/en/support/` | Häufige Fragen, Fehler melden, Kontakt |
| Rechtliches | `/impressum/`, `/datenschutz/`, `/datenschutz/app/`, `/en/privacy/app/` | Impressum, Datenschutz der Website und der Apps |

Die Adressen von Datenschutz und Support stehen in den Store-Einträgen der Apps und ändern sich nicht.

### Für Suchmaschinen und Sprachmodelle

Alles entsteht beim Build, auch für die übernommene Referenz. Von Hand ist nichts zu pflegen.

| Adresse | Inhalt |
|---|---|
| `/robots.txt` | erlaubt allen Crawlern alles, auch KI-Crawlern wie GPTBot, ClaudeBot, PerplexityBot und Google-Extended, und nennt die Sitemap |
| `/sitemap-index.xml` | alle Seiten (Starlight) |
| `/llms.txt` | Übersicht nach [llmstxt.org](https://llmstxt.org): jede Seite mit Titel, Beschreibung und Link auf ihre Markdown-Fassung |
| `/llms-full.txt` | alle Seiten in einem Markdown-Dokument |
| `<seite>.md` | jede Seite als Markdown, `/funktionen/` als `/funktionen.md`, die Startseite als `/index.md`. Jede Seite verlinkt ihre Fassung mit `<link rel="alternate" type="text/markdown">` |

Die Startseite beschreibt Tutti und das Projekt als JSON-LD (`SoftwareApplication`, `Organization`), die
Support-Seiten ihre häufigen Fragen (`FAQPage`). Übernommene Seiten bekommen als Beschreibung den ersten Absatz
ihres Textes.

### Anleitung und Referenz

- **Anleitungen** entstehen hier unter `src/content/docs/docs/` und erklären Aufgaben Schritt für Schritt.
- **Referenz** (Konfiguration, Anmeldung, Rollen, API) bleibt in den Repos, zu denen sie gehört. Sie wird bei jedem
  Build aus dem neuesten Release auf GitHub übernommen. Welche Abschnitte welcher Dateien wohin kommen, steht in
  [`sources.yaml`](sources.yaml).

Ein neues Repo kommt mit einem Eintrag in `sources.yaml` dazu. Jede übernommene Seite nennt am Ende ihre Quelle und
den Stand.

## Konfiguration

Alle Variablen sind optional.

| Variable | Standard | Bedeutung |
|---|---|---|
| `SITE_URL` | `https://tutti-verein.app` | Adresse der Website ohne Pfad, für kanonische Links und die Sitemap |
| `BASE_PATH` | `/` | Pfad unter der Adresse, z. B. `/tutti-website/` für GitHub Pages ohne eigene Domain |
| `GITHUB_TOKEN` | leer | Token für die GitHub-API beim Übernehmen, hebt nur das Abfragelimit an (öffentliche Repos) |
| `SYNC_OFFLINE` | leer | `1` schreibt Platzhalter statt die Repos abzufragen |
| `SYNC_LOCAL` | leer | lokale Checkouts statt GitHub, z. B. `server=../Tutti`, mehrere durch Leerzeichen getrennt |

Inhalte, die keine Programmierung brauchen, stehen in `src/data/`:

| Datei | Inhalt |
|---|---|
| `site.yaml` | Name, Beschreibung, Links zu Quellcode und Issues, Kontakt, Navigation, Fußzeile |
| `features.yaml` | Funktionen auf Startseite und `/funktionen/` |
| `apps.yaml` | Apps und Store-Links (leer, bis die Apps im Store sind) |
| `screenshots.yaml` | Screenshots aus den Repos, hell und dunkel |
| `faq.yaml` | Häufige Fragen auf der Support-Seite, Deutsch und Englisch |
| `legal.yaml` | Angaben für Impressum und Datenschutz, Freigabe (`approved`) |

## Rechtstexte freigeben

Impressum und Datenschutz sind Entwürfe mit Platzhaltern in `<…>`. Solange `src/data/legal.yaml` nicht freigegeben
ist, bricht der Pages-Workflow vor dem Build ab.

1. In `src/data/legal.yaml` Name, Anschrift, Anbieter und Löschfrist der Demo und die Aufsichtsbehörde
   eintragen und `updated` auf das Datum setzen.
2. Impressum und beide Datenschutzerklärungen in der Vorschau lesen (`npm run build && npx astro preview`).
3. `approved: true` setzen.
4. `npm run check:release` meldet `legal pages ready`.

## Veröffentlichung

Das Repo wird von Forgejo per Push-Mirror nach GitHub gespiegelt und muss dort öffentlich sein.
`.github/workflows/pages.yml` baut die Website bei jedem Push auf `main` und bei einem `repository_dispatch` vom Typ
`source-released`. Einen zeitgesteuerten Neubau gibt es nicht: Die Website ändert sich nur mit einem eigenen Release
oder einem Release einer Quelle, und jede Quelle meldet ihre Releases so. Von Hand, mit einem Token mit
„Contents: Read and write“ auf dieses Repo:

```sh
read -s TOKEN
printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" \
  | curl -fsS --config - -X POST -H "Accept: application/vnd.github+json" \
    -d '{"event_type":"source-released"}' https://api.github.com/repos/<besitzer>/tutti-website/dispatches
unset TOKEN
```

Einrichtung auf GitHub: Settings → Pages → Source „GitHub Actions“, eigene Domain eintragen, „Enforce HTTPS“.
Eine Quelle, die nicht gelesen werden kann, stoppt das Deployment. Die Website behält dann den letzten Stand.
Beim Start von Hand lässt sich das mit „allow missing sources“ übergehen.

## Entwicklung

Voraussetzung ist Node 22.

```sh
npm ci
npm run sync -- --local server=../tutti   # oder --offline für Platzhalter
npm run dev                                # http://localhost:4321/
```

| Befehl | Zweck |
|---|---|
| `npm run build` | Build nach `dist/` |
| `npm test` | Unit-Tests der Skripte (`test/*.test.mjs`) |
| `npm run test:site` | Tests des Builds: feste Adressen, interne Links, keine fremden Server |
| `sh scripts/verify.sh` | alles wie in der CI, Build unter `/tutti-website/` |

Aufbau:

```text
sources.yaml              was aus welchem Repo übernommen wird
scripts/sync-sources.mjs  Übernahme (scripts/lib/ für Markdown, Quellen, Adressen)
scripts/check-release.mjs Freigabe der Rechtstexte
src/pages/                Projektseiten
src/content/docs/docs/    Anleitungen der Dokumentation
src/data/                 Inhalte als YAML
src/components/           Bausteine der Projektseiten (site/) und Anpassungen von Starlight (docs/)
src/styles/               Farben (tokens.css), Starlight und Projektseiten
test/                     Tests, test/site/ läuft gegen dist/
```

Regeln für Branches, Commits, Sprache und PRs stehen zentral im Repo `engineering-handbook`.

## Lizenz

Noch nicht festgelegt.
