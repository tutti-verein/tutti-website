# CLAUDE.md

Allgemeine Regeln (Git Flow, Merge-Art, Sprache, Commits, PRs, Issues, Inline-Doku, Docker-Images, Compose-Dateien)
stehen im Repo `engineering-handbook` und werden hier nicht wiederholt. Diese Datei beschreibt nur dieses Repo.

## Überblick

Website des Projekts Tutti (Repo `Tutti`, Apps in `tutti-ios` und `tutti-android`). Sie hat zwei Aufgaben:

- das Projekt vorstellen
- die Seiten dauerhaft bereithalten, die App-Stores und Gesetz verlangen: Datenschutzerklärung der Apps
  (Tutti #259), Impressum, Spenden (Tutti #258), Zugang zur Demo-Instanz (Tutti #256, homelab #305)

Noch kein Code. Technik und Betrieb werden mit dem ersten Inhalt festgelegt.

Aufbau, Phasen und offene Entscheidungen stehen in [docs/projektplan.md](docs/projektplan.md), der Gesamtplan für
Server, Apps, Website und Demo in Tutti unter `docs/veroeffentlichung.md`.

## Befehle

Noch kein Code, keine Tests und kein Lint. Die Befehle kommen mit dem ersten Code hierher.

## Architektur

- Die Adressen der Datenschutzerklärung und der Demo stehen in den Store-Einträgen der Apps. Sie ändern sich nie,
  auch nicht bei einem Umbau der Website. Eine verschobene Seite bekommt eine Weiterleitung.
- Rechtstexte (Datenschutz, Impressum) nennen den Verantwortlichen. Diese Angaben trägt nur der Mensch ein, Entwürfe
  behalten Platzhalter (Entwurf der Datenschutzerklärung in einem Kommentar in Tutti #256).
- Die Website lädt nichts von fremden Servern (keine CDN-Schriften, kein Tracking, keine eingebetteten Dienste).
  So bleibt die Datenschutzerklärung der Website kurz und stimmt mit der Aussage „kein Tracking“ der Apps überein.
- Screenshots und Beispiele nutzen nur erfundene Vereine (Stadtkapelle Beispielstadt, Brassband Musterhausen).

## CI und Release

Noch keine Workflows.

## Abweichungen von den Konventionen

Keine.
