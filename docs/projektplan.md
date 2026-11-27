# Projektplan tutti-website

Plan für die Website `tutti-verein.app`. Stand 27.11.2026, keine Freigabe. Der Gesamtplan für Server, Apps, Demo und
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

Wie die Websites von Wonderbrass und dem Musikverein Hart, damit Wartung und Agents gleich bleiben:

- **Jekyll** mit Bootstrap 5 (Sass über das Gem `bootstrap`), eigene Plugins in `_plugins/`.
- **Inhalte aus Daten:** Funktionen, FAQ, Screenshots, Store-Links, Navigation und Kosten in `_data/*.yml`. Die
  Vorlagen laufen nur darüber.
- **Erscheinungsbild von Tutti:** Logo, App-Icon und Farben kommen aus dem Repo `tutti` (`assets/icon/`,
  Farb-Tokens aus `theme.py`). Hell und dunkel über `prefers-color-scheme`. Die Schriften liegen im Repo.
- **Build** in `.github/workflows/pages.yml` mit `bundle exec jekyll build`, Upload nach GitHub Pages. Ein eigener
  Build ist nötig, weil der Standard-Build von Pages keine eigenen Plugins erlaubt. Es gibt keinen geplanten
  Neubau, deshalb ist kein `heartbeat` nötig.
- **Tests** in Forgejo (`.forgejo/workflows/test.yml`, `bundle exec rake`): Daten-Tests, Build, interne Links, Pflichtseiten
  vorhanden, JSON der `.well-known`-Dateien gültig, keine externen Ressourcen im HTML.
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
| `/selbst-hosten/` | Was man braucht (Server, Docker, Anmeldeanbieter), Kurzanleitung, Link zum README auf GitHub, Image `ghcr.io/<org>/tutti` | – |
| `/app/` | Was die Apps können, Einrichtung per Adresse oder QR-Code, Mindestversionen, Store-Badges | – |
| `/setup/` | Ziel des Knopfs „In der App einrichten“ (Tutti #290). Liest `#server=…` aus dem Fragment, zeigt Adresse und Store-Links. Ist die App installiert, öffnet iOS bzw. Android sie direkt | Apps |
| `/support/` | FAQ, Fehler melden (GitHub-Issues, Formulare), E-Mail `support@tutti-verein.app`, Antwortzeit ehrlich nennen | App Store („Support URL“) |
| `/datenschutz/` | Datenschutz der Website: GitHub Pages als Hoster (Server-Logs bei GitHub), keine Cookies, kein Tracking, E-Mail-Kontakt | Website |
| `/datenschutz/app/` und `/en/privacy/app/` | Datenschutz der Apps, siehe unten | App Store, Google Play |
| `/impressum/` | Angaben nach § 5 DDG, siehe unten | Website |
| `/spenden/` | Warum Spenden, Kosten pro Jahr (aus `_data/kosten.yml`), Spendenwege, Hinweis „keine Spendenquittung, kein steuerlicher Abzug“ | – |
| `/neuigkeiten/` | Kurze Release-Notes von Server und Apps (Daten, keine Blog-Plattform) | – |
| `/404.html` | Fehlerseite | – |

Dateien ohne Seite:

| Pfad | Inhalt |
|---|---|
| `/.well-known/apple-app-site-association` | `applinks` für `/setup/*`. Die Anmeldung läuft über `tutti://oauth` und braucht die Website nicht (Tutti #257). App-ID `<TeamID>.<BundleID>` aus `_data/apps.yml` |
| `/.well-known/assetlinks.json` | Paketname und SHA-256-Fingerabdruck des **App-Signaturschlüssels von Google Play** (nicht des Upload-Schlüssels) |
| `/CNAME` | `tutti-verein.app` |
| `/robots.txt`, `/sitemap.xml` | Standard, `/auth/` und `/setup/` ausgeschlossen |

Hinweise zu `.well-known`:

- Jekyll lässt Ordner mit Punkt weg, `_config.yml` braucht deshalb `include: [".well-known"]`.
- Die Apple-Datei hat keine Endung. GitHub Pages schickt dafür eventuell nicht `application/json`. Apple holt die
  Datei über sein CDN. Nach dem ersten Deploy mit
  `curl -sI https://app-site-association.cdn-apple.com/a/v1/tutti-verein.app` prüfen, ob sie dort ankommt. Wenn
  nicht: Die Datei als `/.well-known/apple-app-site-association.json` ablegen und über ein Plugin zusätzlich ohne
  Endung ausgeben, oder die Domain auf einen Dienst legen, der Header setzen kann.
- Keine Weiterleitung auf diesen Pfaden, sonst verwerfen Apple und Google die Dateien.

## Rechtstexte

Keine Rechtsberatung. Die Texte werden vor der Veröffentlichung vom Menschen geprüft.

### Datenschutz der Apps

Gliederung, angelehnt an den Entwurf in Tutti #256:

1. Verantwortlicher für die App: der Entwickler (Name, Kontakt `datenschutz@tutti-verein.app`).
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
- Die Daten stehen in `_data/impressum.yml` wie bei den anderen Websites.

### Store-Badges

- Offizielle Badges von Apple („Laden im App Store“) und Google („Jetzt bei Google Play“) in deutscher Fassung, als
  SVG bzw. PNG im Repo. Die Richtlinien beider Anbieter gelten: Größe, Abstand, nicht verändern.
- Bis die Apps im Store sind, steht dort „Bald im App Store“ ohne Badge. Store-Badges ohne Link sind nicht erlaubt.

## Phasen

### Grundgerüst

- [x] Standardstruktur.
- [ ] `CLAUDE.md` um Technik, Befehle und CI ergänzen. Den Verweis auf homelab #305 ersetzen, weil die Demo auf
      einen eigenen VPS kommt (Gesamtplan).
- [ ] Jekyll, Bootstrap, Layouts, Navigation, Hell/Dunkel, Schriften im Repo, Logo und Farben aus `tutti`.
- [ ] Tests (`Rakefile`, `test/`) und `.forgejo/workflows/test.yml`, `release.yml`.
- [ ] `.github/workflows/pages.yml`, `CNAME`.
- [ ] Subagent `tutti-website-content-editor` nach dem Vorbild der anderen Websites (Inhalte nur über `_data/`).

### Pflichtseiten für die Stores

- [ ] `/datenschutz/`, `/datenschutz/app/`, `/en/privacy/app/`, `/impressum/`, `/support/`, `/en/support/`.
- [ ] `/setup/` und die beiden `.well-known`-Dateien (mit Platzhaltern, bis Team-ID und
      Fingerabdruck feststehen).
- [ ] Prüfung der Apple-Datei über das CDN, siehe oben.

### Vorstellung

- [ ] Startseite, Funktionen, Selbst hosten, App.
- [ ] Screenshots: Web aus `tutti/docs/screenshots/` (nur erfundene Gruppen), Apps aus den Store-Screenshots.
- [ ] Spendenseite mit Kosten und Spendenwegen.
- [ ] Neuigkeiten.

### Store-Start

- [ ] Badges mit echten Store-Links, sobald die Apps freigegeben sind.
- [ ] Echte Team-ID, Bundle-ID, Paketname und Fingerabdruck in `_data/apps.yml`.

## Aufgaben für den Menschen

- [ ] Domain `tutti-verein.app` kaufen (Vorschlag im Gesamtplan) und automatische Verlängerung einschalten.
- [ ] DNS für GitHub Pages: Apex als A-Einträge `185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
      `185.199.111.153` und AAAA-Einträge `2606:50c0:8000::153` bis `2606:50c0:8003::153`, `www` als CNAME auf
      `<org>.github.io`. Werte vorher in der GitHub-Doku „Managing a custom domain“ gegenprüfen.
- [ ] Domain in der GitHub-Organisation verifizieren (TXT-Eintrag), damit niemand anderes sie für Pages nutzen kann.
- [ ] Repo `tutti-website` in der GitHub-Organisation anlegen (öffentlich, leer), Push-Mirror in Forgejo einrichten
      (Token mit Schreibrecht nur auf dieses Repo).
- [ ] Auf GitHub: Settings → Pages → Source „GitHub Actions“, Custom Domain eintragen, „Enforce HTTPS“.
- [ ] Impressum: Anschrift festlegen (siehe oben).
- [ ] Spendendienst wählen, Konto anlegen, Link eintragen.
- [ ] Rechtstexte vor der Veröffentlichung lesen und freigeben.
