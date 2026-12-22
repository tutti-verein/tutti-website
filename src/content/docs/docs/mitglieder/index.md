---
title: Mitgliederverwaltung
description: Das Modul Mitgliederverwaltung von Tutti im Überblick - Kartei, eigenes Stammblatt, Ehrungen, Qualifikationen, Beiträge und Datenschutz.
sidebar:
  order: 0
  label: Überblick
---

Das Modul **Mitgliederverwaltung** führt die Kartei des Vereins, auch für Mitglieder ohne Anmeldung wie Fördernde,
Ehrenmitglieder und Kinder. Die Kartei gehört dem Verein: Alle Gruppen, die das Modul eingeschaltet haben, arbeiten mit
derselben.

## Was das Modul kann

- **Kartei und Stammblatt:** Status, Bereiche, Funktionen und Instrumente mit Verlauf, dazu Kontakte, Foto, eigene
  Felder, Familien und Erziehungsberechtigte. Die Mitgliederliste lässt sich zu jedem Stichtag auswerten.
- **Meine Daten:** Mitglieder pflegen Anschrift, Kontakte, Foto und Einwilligungen selbst. Unter „Geänderte Daten“
  sieht der Mitgliederwart, was sich geändert hat.
- **Gruppen und Rollen:** Der Bereich in der Kartei bestimmt, in welcher Gruppe jemand Mitglied ist. Eine Funktion kann
  eine Rolle vergeben, solange sie läuft.
- **Ehrungen und Qualifikationen:** fällige Ehrungen je Jahr mit Bestellliste und Spickzettel für die Laudatio,
  Nachweise mit Ablaufdatum.
- **Beiträge und Bankdaten:** Beitragsarten, Beiträge je Person und SEPA-Mandate. Die IBAN liegt verschlüsselt in der
  Datenbank, und Tutti protokolliert, wer Bankdaten ansieht oder ändert.
- **Listen und Verbandsmeldung:** Adressen, Telefonnummern, Geburtstage und Jubiläen als PDF oder CSV,
  Adressetiketten und Stammblätter als PDF.
- **Austritt und Datenschutz:** Ein Austritt beendet Funktionen, Mitgliedschaften und Rollen. Löschfristen legt der
  Verein fest, die Auskunft für eine Person gibt es als PDF oder JSON.

Alle Funktionen stehen unter [Mitgliederverwaltung auf der Funktionsseite](/funktionen/#mitglieder).

## Wer es benutzt

Der Mitgliederwart pflegt die Kartei. Beiträge und Bankdaten sieht er nicht, dafür braucht es ein eigenes Recht. Der
Ausschuss liest die Kartei. Ein Mitglied sieht nur die eigenen Daten und die minderjähriger Kinder, für die es erziehungsberechtigt ist. Was eine Rolle darf, steht
unter [Rollen und Rechte](/docs/referenz/server/rollen-und-rechte/).

## Erste Schritte

1. Für Bankdaten setzt der Betreiber zuerst `DATA_ENCRYPTION_KEY`, siehe
   [Datenschutz für Betreiber](/docs/referenz/server/datenschutz/). Alles andere geht auch ohne den Schlüssel.
2. Das Modul „Mitgliederverwaltung“ für die Gruppe einschalten. Bei neuen Gruppen ist es ausgeschaltet. Beim
   Einschalten kommen die bisherigen Mitglieder der Gruppe in die Kartei.
3. In der Verwaltung unter „Wertelisten“ Status, Bereiche und Funktionen anpassen, bei Bedarf auch „Ehrungskatalog“ und
   „Beitragsarten“.
4. Unter „Mitglieder“ die übrigen Personen mit „Mitglied anlegen“ eintragen.
5. Wer Tutti selbst benutzen soll, bekommt vom Stammblatt aus einen persönlichen Zugangslink, siehe
   [Mitglieder aufnehmen](/docs/verein/mitglieder-aufnehmen/#mit-der-mitgliederverwaltung).

Solange das Modul eingeschaltet ist, kommen Mitglieder nur über die Kartei in die Gruppe.

## Weiterlesen

Die Funktionen des Moduls im Detail beschreibt die Seite
[Mitgliederverwaltung im Detail](/docs/referenz/server/funktionen-mitglieder/).
