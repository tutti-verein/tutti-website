# Projektplan tutti-website

Plan für die Website `tutti-verein.app`. Stand 28.11.2026, keine Freigabe. Der Gesamtplan für Server, Apps, Demo und
Kosten steht im Repo `tutti` unter `docs/veroeffentlichung.md`. Hier steht nur, was die Website betrifft.

Mit **(Mensch)** markierte Punkte erledigt nur der Mensch.

Dieses Repo wird nach GitHub gespiegelt und ist dort öffentlich. Deshalb stehen hier und im Code keine Hostnamen,
Pfade oder Namen der privaten Infrastruktur.

## Ziel

- Das Projekt so vorstellen, dass ein Verein in einer Minute versteht, was Tutti kann und wie er es bekommt.
- Auf App Store und Google Play verlinken und die Installation auf dem eigenen Server erklären (Verweis auf das
  README im GitHub-Repo `tutti`).
- Alles liefern, was Apple und Google für die Store-Einträge verlangen: Datenschutzerklärung, Support-Seite mit
  Kontakt und Impressum. Diese Adressen bleiben dauerhaft gleich.
- Dateien für die Apps bereitstellen: `.well-known` für Universal Links und App Links und die Einrichtungsseite.
- Der einzige Ort für Spenden, mit offenen Kosten.
- Keine Cookies, kein Tracking, keine externen Schriften oder CDNs. Deshalb braucht die Seite keinen Cookie-Banner.

Vorbilder: [prologue.audio](https://prologue.audio) (Startseite mit Store-Badges, Releases, Datenschutz, Fehler
melden) und [plappa.me](https://plappa.me) (Doku, Updates, Datenschutz, Impressum). Anders als bei beiden gibt es
hier keine Analytics und keine Absturzdienste.

## Technik

Entscheidung vom 28.11.2026: Astro mit Starlight statt Jekyll. Der Grund ist die Dokumentation. Anleitungen und die
Referenz aus den Repos sollen an einem Ort liegen, mit Suche, Sidebar und hell/dunkel. Starlight bringt das mit,
Jekyll bräuchte dafür ein eigenes Theme. Wartung und Agents unterscheiden sich deshalb von den anderen Websites, die mit
Jekyll gebaut sind.

- **Astro 7 und Starlight** mit festen Versionen in `package.json`. Projektseiten in `src/pages/` mit eigenem
  Layout, Dokumentation unter `/docs/` mit Starlight. Suche über Pagefind, im Build erzeugt, ohne fremden Dienst.
- **Inhalte aus Daten:** Funktionen, FAQ, Screenshots, Store-Links, Navigation und Rechtsangaben in
  `src/data/*.yaml`, geprüft mit zod-Schemas. Die Vorlagen laufen nur darüber.
- **Referenz aus den Repos:** `sources.yaml` nennt Dateien und Abschnitte. `scripts/sync-sources.mjs` holt sie beim
  Build vom neuesten Release auf GitHub und schreibt Links auf die Seiten der Website um. So liegt jeder Text nur an
  einer Stelle. Die Release-Notes für `/neuigkeiten/` kommen auf demselben Weg.
- **Erscheinungsbild von Tutti:** Logo, App-Icon und Farben aus dem Repo `tutti` (`assets/icon/`, Farb-Tokens aus
  `theme.py`). Hell und dunkel mit einem Schalter für Projektseiten und Doku. Systemschrift, nichts von fremden
  Servern.
- **Build** in `.github/workflows/pages.yml`: Freigabe der Rechtstexte prüfen, Übernahme, Build, Test des Builds,
  Upload nach GitHub Pages. Neubau bei Push auf `main` und per `repository_dispatch` nach einem Release einer Quelle, nicht
  zeitgesteuert.
- **Tests** in Forgejo (`.forgejo/workflows/test.yml`, `scripts/verify.sh`): Unit-Tests der Übernahme, Build unter
  einem Unterpfad, Pflichtseiten vorhanden, interne Links gültig, keine externen Ressourcen im HTML.
- **Release** wie bei den anderen Websites (`release.yml`, Tag `YYYY.MM.N`).
- **Spiegel:** Forgejo-Push-Mirror nach `github.com/<org>/tutti-website`. Das Repo muss dort öffentlich sein, weil
  GitHub Pages im kostenlosen Plan nur öffentliche Repos ausliefert.
- **Sprache:** Deutsch. Datenschutz der Apps und Support zusätzlich auf Englisch unter `/en/`, weil die Prüfer von
  Apple und Google Englisch lesen. Eine vollständige englische Seite kommt später, falls nötig.

## Seiten

| Pfad | Inhalt | Pflicht für |
|---|---|---|
| `/` | Hero mit Logo, ein Satz zum Zweck, Store-Badges, Screenshots (Web und Apps), Funktionen (Noten, Setlists, „Meine Mappe“, Import, Inventar, QR-Codes), „Selbst hosten“, „Demo ausprobieren“ (falls freigegeben) | – |
| `/funktionen/` | Module im Einzelnen mit Screenshots | – |
| `/selbst-hosten/` | Was man braucht (Server, Docker, Anmeldeanbieter), Kurzanleitung, Links auf die Referenz aus `docs/` von Tutti, Image `ghcr.io/<org>/tutti` | – |
| `/app/` | Was die Apps können, Einrichtung per Adresse oder QR-Code, Mindestversionen, Store-Badges | – |
| `/setup/` | Ziel des Knopfs „In der App einrichten“ (Tutti #290). Liest `#server=…` aus dem Fragment, zeigt Adresse und Store-Links. Ist die App installiert, öffnet iOS bzw. Android sie direkt | Apps |
| `/support/` | FAQ, Fehler melden (GitHub-Issues, Formulare), E-Mail `info@tutti-verein.app`, Antwortzeit ehrlich nennen | App Store („Support URL“) |
| `/datenschutz/` | Datenschutz der Website: GitHub Pages als Hoster (Server-Logs bei GitHub), keine Cookies, kein Tracking, E-Mail-Kontakt | Website |
| `/datenschutz/app/` und `/en/privacy/app/` | Datenschutz der Apps, siehe unten | App Store, Google Play |
| `/impressum/` | Angaben nach § 5 DDG, siehe unten | Website |
| `/spenden/` | Erst, wenn es einen Spendenweg gibt (Tutti #258, Entscheidung 27.11.2026): warum Spenden, Kosten pro Jahr, Spendenwege, Hinweis „keine Spendenquittung, kein steuerlicher Abzug“ | – |
| `/neuigkeiten/` | Release-Notes von Server und Apps, beim Build von GitHub übernommen | – |
| `/docs/` | Dokumentation: Anleitungen (Erste Schritte, Im Verein, Apps, Betrieb) und Referenz aus den Repos | – |
| `/404.html` | Fehlerseite | – |

Dateien ohne Seite:

| Pfad | Inhalt |
|---|---|
| `/.well-known/apple-app-site-association` | `applinks` für `/setup/*`. Die Anmeldung läuft über `tutti://oauth` und braucht die Website nicht (Tutti #257). App-ID `<TeamID>.<BundleID>` aus `src/data/apps.yaml` |
| `/.well-known/assetlinks.json` | Paketname und SHA-256-Fingerabdruck des **App-Signaturschlüssels von Google Play** (nicht des Upload-Schlüssels) |
| `/robots.txt`, `/sitemap-index.xml` | Alle Crawler zugelassen, auch KI-Crawler (Entscheidung 05.12.2026, #20). Ob `/setup/` ausgeschlossen wird, entscheidet sich mit der Seite |
| `/llms.txt`, `/llms-full.txt`, `<seite>.md` | Fassungen für Sprachmodelle, beim Build aus den fertigen Seiten (#20) |

Hinweise zu `.well-known`:

- Die Dateien liegen unter `public/.well-known/`, Astro kopiert sie unverändert. Die eigene Domain wird in den
  Pages-Einstellungen eingetragen, eine Datei `CNAME` braucht der Build mit Actions nicht.
- Die Apple-Datei hat keine Endung. GitHub Pages schickt dafür eventuell nicht `application/json`. Apple holt die
  Datei über sein CDN. Nach dem ersten Deploy mit
  `curl -sI https://app-site-association.cdn-apple.com/a/v1/tutti-verein.app` prüfen, ob sie dort ankommt. Wenn
  nicht: Die Datei als `/.well-known/apple-app-site-association.json` ablegen und über einen Endpunkt in `src/pages/` zusätzlich
  ohne Endung ausgeben, oder die Domain auf einen Dienst legen, der Header setzen kann.
- Keine Weiterleitung auf diesen Pfaden, sonst verwerfen Apple und Google die Dateien.

## Rechtstexte

Keine Rechtsberatung. Die Texte werden vor der Veröffentlichung vom Menschen geprüft.

### Datenschutz der Apps

Gliederung, angelehnt an den Entwurf in Tutti #256:

1. Verantwortlicher für die App: der Entwickler (Name, Kontakt `info@tutti-verein.app`).
2. Die App sendet Daten nur an den Tutti-Server, den der Nutzer selbst eingibt. Verantwortlich für die Verarbeitung
   dort ist dessen Betreiber, in der Regel der Verein. Der Entwickler hat keinen Zugriff darauf.
3. Gespeichert auf dem Gerät: Serveradresse, Tokens der Anmeldung (Schlüsselbund bzw. Android Keystore),
   heruntergeladene Noten für den Offline-Betrieb. Löschen über Abmelden oder Deinstallieren.
4. Kamera nur für den QR-Scanner. Bilder werden nicht gespeichert und nicht gesendet.
5. Keine Analytics, keine Werbung, kein Tracking, keine Weitergabe. Absturzberichte nur, wenn der Nutzer sie im
   System für Entwickler freigibt (Apple bzw. Google).
6. Demo-Instanz: erfundene Benutzer und Daten, keine Speicherung von IP-Adressen, tägliches Löschen.
7. Rechte der Betroffenen, Beschwerderecht bei der Aufsichtsbehörde, Stand und Änderungen.

### Impressum

- Für eine nicht kommerzielle Seite ist die Pflicht nach § 5 DDG umstritten. Wegen der Spenden und der Store-Einträge
  ist ein Impressum die sichere Wahl.
- Es braucht eine ladungsfähige Anschrift. **Offen (Mensch):** Privatanschrift oder eine c/o-Adresse bzw. ein
  Impressum-Dienst (kostet einige Euro im Monat). Ein Postfach reicht nicht.
- Die Daten stehen in `src/data/legal.yaml`. Solange `approved` nicht `true` ist oder ein Platzhalter `<…>` übrig ist,
  bricht das Deployment ab (`scripts/check-release.mjs`).

### Store-Badges

- Offizielle Badges von Apple („Laden im App Store“) und Google („Jetzt bei Google Play“) in deutscher Fassung, als
  SVG bzw. PNG im Repo (`src/assets/`). Die Richtlinien beider Anbieter gelten: Größe, Abstand, nicht verändern.
- Bis die Apps im Store sind, steht dort „Bald im App Store“ ohne Badge. Store-Badges ohne Link sind nicht erlaubt.

## Phasen

### Grundgerüst

- [x] Standardstruktur.
- [x] `CLAUDE.md` um Technik, Befehle und CI ergänzen.
- [x] Astro und Starlight, Layout der Projektseiten, Navigation, hell/dunkel, Logo und Farben aus `tutti`.
- [x] Übernahme aus den Repos (`sources.yaml`, `scripts/sync-sources.mjs`) mit Tests.
- [x] Tests (`test/`, `scripts/verify.sh`) und `.forgejo/workflows/test.yml`, `release.yml`.
- [x] `.github/workflows/pages.yml`.
- [x] Subagent `tutti-website-content-editor` (Inhalte nur über Daten, Anleitungen und `sources.yaml`).

### Pflichtseiten für die Stores

- [x] `/datenschutz/`, `/datenschutz/app/`, `/en/privacy/app/`, `/impressum/`, `/support/`, `/en/support/` als
      Entwürfe mit Platzhaltern.
- [ ] Rechtstexte prüfen, Angaben eintragen und freigeben **(Mensch)**.
- [ ] `/setup/` und die beiden `.well-known`-Dateien, nach der Entscheidung in Tutti #290 (mit Platzhaltern, bis
      Team-ID und Fingerabdruck feststehen).
- [ ] Prüfung der Apple-Datei über das CDN, siehe oben.

### Vorstellung

- [x] Startseite, Funktionen, Selbst hosten, App.
- [x] Screenshots der Weboberfläche aus `tutti/docs/screenshots/` (nur erfundene Gruppen), beim Build übernommen.
- [ ] Screenshots der Apps aus den Store-Screenshots, sobald die Apps auf GitHub sind (Eintrag in `sources.yaml`).
- [x] Neuigkeiten aus den Releases.
- [ ] Spendenseite, erst wenn es einen Spendenweg gibt.

### Dokumentation

- [x] Gerüst der Anleitungen: Erste Schritte, Im Verein, Apps, Betrieb.
- [x] Referenz des Servers aus `docs/` von Tutti (bis 28.11.2026 aus Abschnitten des README, das jetzt nur noch das
  Projekt beschreibt und hierher verlinkt).
- [ ] Anleitungen ausbauen: Noten und Stimmen, Setlists, Inventar, Apps einrichten, Update und Sicherung.
- [ ] Referenz der Apps, sobald `tutti-ios` und `tutti-android` auf GitHub sind.
- [x] Für Sprachmodelle lesbar (#20): `llms.txt`, `llms-full.txt`, jede Seite als Markdown, JSON-LD, `robots.txt`.
- [x] Nach dem ersten Deploy mit `curl -I` geprüft (05.12.2026): GitHub Pages liefert `.md` als
      `text/markdown; charset=utf-8`, `llms.txt`, `llms-full.txt` und `robots.txt` als `text/plain; charset=utf-8`.

### Store-Start

- [ ] Badges mit echten Store-Links, sobald die Apps freigegeben sind.
- [ ] Echte Team-ID, Bundle-ID, Paketname und Fingerabdruck in `src/data/apps.yaml`.

## Aufgaben für den Menschen

- [x] Repo `tutti-website` in der GitHub-Organisation anlegen (öffentlich, leer), Push-Mirror in Forgejo einrichten
      (Token mit Schreibrecht nur auf dieses Repo).
- [x] Release-Workflow von `tutti` meldet Releases per `repository_dispatch` (Secret `WEBSITE_DISPATCH_TOKEN`,
      Variable `WEBSITE_REPO`, 28.11.2026).
- [x] Rechtstexte gelesen, Angaben in `src/data/legal.yaml` eingetragen und freigegeben (28.11.2026).
- [x] Auf GitHub: Settings → Pages → Source „GitHub Actions“.
- [x] Erstes Deployment von Hand mit „allow missing sources“, solange `tutti` auf GitHub noch kein Release hat.

### Umstellung auf die eigene Domain

Seit dem 01.12.2026 läuft die Website unter `https://tutti-verein.app/`, die alte Adresse
`https://<org>.github.io/tutti-website/` leitet dorthin weiter. Öffentliche Kontaktadresse für alles ist
`info@tutti-verein.app`, die Domain hat eine Catch-all-Weiterleitung (Entscheidung 01.12.2026). Im Code ändert sich für die Domain nichts:
Der Pages-Workflow liest Adresse und Pfad aus den Einstellungen von GitHub Pages.

1. [x] Domain `tutti-verein.app` kaufen, automatische Verlängerung einschalten.
2. [x] Domain in der GitHub-Organisation verifizieren (Organization settings → Pages → Add a domain, TXT-Eintrag
       `_github-pages-challenge-<org>`). Erst danach die übrigen Einträge, sonst könnte ein anderes Konto die Domain
       für seine Pages beanspruchen.
3. [x] DNS: Apex als A-Einträge `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` und
       AAAA-Einträge `2606:50c0:8000::153` bis `2606:50c0:8003::153`, `www` als CNAME auf `<org>.github.io`. Werte
       vorher in der GitHub-Doku „Managing a custom domain“ gegenprüfen.
4. [x] Postfächer oder Weiterleitungen für die Kontaktadressen der Domain einrichten (Catch-all, 01.12.2026).
5. [x] Repo `tutti-website` → Settings → Pages → Custom domain `tutti-verein.app` eintragen, warten bis die
       DNS-Prüfung grün ist und das Zertifikat ausgestellt ist, dann „Enforce HTTPS“.
6. [x] Actions → `pages` → Run workflow. Der bisherige Stand ist für den Unterpfad `/tutti-website/` gebaut, unter
       der Domain liegt die Seite im Wurzelpfad. Bis zu diesem Lauf zeigen interne Links ins Leere.
7. [ ] Kontaktadressen in `site.yaml` und `legal.yaml` auf die Domain umstellen (PR, `updated` in
       `legal.yaml` mit anheben), Release nach `main`.
8. [x] Prüfen: `https://tutti-verein.app/`, `/datenschutz/app/`, `/support/`, `/impressum/` laden, die alte
       Pages-Adresse leitet auf die Domain weiter.
9. [ ] Erst jetzt die Adressen von Datenschutz und Support in die Store-Einträge der Apps übernehmen. Sie ändern sich
       danach nie mehr.
