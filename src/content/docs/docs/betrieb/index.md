---
title: Betrieb
description: Tutti auf dem eigenen Server installieren, aktualisieren und sichern.
sidebar:
  order: 0
  label: Überblick
---

Tutti läuft als Docker-Image zusammen mit Postgres. Eine Installation gehört zu einem Verein und hat genau einen
Anmeldeanbieter.

## Der Weg zur eigenen Installation

Laufen Reverse-Proxy und Anmeldeanbieter schon, startet der [Schnellstart](/docs/referenz/server/schnellstart/) App und
Postgres per Compose in wenigen Schritten. Die folgenden Schritte sind der ausführlichere Weg.

1. **Stack anlegen** nach [Betrieb mit Docker](/docs/referenz/server/betrieb-mit-docker/).
2. **Konfigurieren** nach [Konfiguration](/docs/referenz/server/konfiguration/). Secrets gehören nie in die `.env`.
3. **Anmeldung anbinden** nach [Anmeldung einrichten](/docs/referenz/server/anmeldung/), für die Apps zusätzlich
   [API anmelden](/docs/referenz/server/api/anmelden/).
4. **Gruppen anlegen** als App-Admin und den Vorstand aufnehmen, siehe
   [Mitglieder aufnehmen](/docs/verein/mitglieder-aufnehmen/).

Wer in Mitgliederverwaltung oder Buchhaltung mit Bankdaten arbeiten will, setzt vorher `DATA_ENCRYPTION_KEY`. Ohne den
Schlüssel läuft Tutti, die Bankdaten bleiben aber gesperrt. Wie er entsteht und warum er nie verloren gehen darf, steht unter
[Datenschutz für Betreiber](/docs/referenz/server/datenschutz/).

Docker Compose ist der empfohlene Weg. Für Kubernetes liegt im Repository ein
[Helm-Chart](https://github.com/tutti-verein/tutti/tree/HEAD/deploy/helm) als Beispiel.

## Laufender Betrieb

- Neue Versionen stehen unter [Neuigkeiten](/neuigkeiten/). Vor einem Update die Änderungen lesen.
- Wie gesichert und wiederhergestellt wird, steht in
  [Sicherung und Updates](/docs/referenz/server/sicherung-und-updates/), auch die laufende Sicherung mit WAL-G.
- Welche Maßnahmen, Löschfristen und Unterlagen zum Datenschutz gehören, beschreibt
  [Datenschutz für Betreiber](/docs/referenz/server/datenschutz/).
- Kennzahlen für Prometheus und das Format der Logs stehen unter
  [Metriken und Logs](/docs/referenz/server/metriken-und-logs/).
