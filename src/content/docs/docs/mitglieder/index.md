---
title: Mitgliederverwaltung
description: Das Modul Mitgliederverwaltung von Tutti im Überblick - Kartei, eigenes Stammblatt, Ehrungen, Qualifikationen, Beitragseinzug, Import und Datenschutz.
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
- **Beitragseinzug:** fällige Beiträge berechnen und per SEPA-Lastschrift einziehen, siehe
  [Beiträge einziehen](#beiträge-einziehen).
- **Import:** Mitglieder aus CSV- oder Excel-Listen übernehmen, siehe [Mitglieder importieren](#mitglieder-importieren).
- **Listen und Verbandsmeldung:** Adressen, Telefonnummern, Geburtstage und Jubiläen als PDF oder CSV,
  Adressetiketten und Stammblätter als PDF.
- **Austritt und Datenschutz:** Ein Austritt beendet Funktionen, Mitgliedschaften und Rollen. Löschfristen legt der
  Verein fest, die Auskunft für eine Person gibt es als PDF oder JSON.

Alle Funktionen stehen unter [Mitgliederverwaltung auf der Funktionsseite](/funktionen/#mitglieder).

## Wer es benutzt

Der Mitgliederwart pflegt die Kartei. Beiträge und Bankdaten sieht er nicht, darum kümmert sich der Kassier. Der
Ausschuss liest die Kartei. Ein Mitglied sieht nur die eigenen Daten und die minderjähriger Kinder, für die es erziehungsberechtigt ist. Was eine Rolle darf, steht
unter [Rollen und Rechte](/docs/referenz/server/rollen-und-rechte/).

## Erste Schritte

1. Für Bankdaten setzt der Betreiber zuerst `DATA_ENCRYPTION_KEY`, siehe
   [Datenschutz für Betreiber](/docs/referenz/server/datenschutz/). Alles andere geht auch ohne den Schlüssel.
2. Das Modul „Mitgliederverwaltung“ für die Gruppe einschalten. Bei neuen Gruppen ist es ausgeschaltet. Beim
   Einschalten kommen die bisherigen Mitglieder der Gruppe in die Kartei.
3. In der Verwaltung unter „Wertelisten“ Status, Bereiche und Funktionen anpassen, bei Bedarf auch „Ehrungskatalog“ und
   „Beitragsarten“.
4. Unter „Mitglieder“ die übrigen Personen mit „Mitglied anlegen“ eintragen oder aus einer Liste
   [importieren](#mitglieder-importieren).
5. Wer Tutti selbst benutzen soll, bekommt vom Stammblatt aus einen persönlichen Zugangslink, siehe
   [Mitglieder aufnehmen](/docs/verein/mitglieder-aufnehmen/#mit-der-mitgliederverwaltung).

Solange das Modul eingeschaltet ist, kommen Mitglieder nur über die Kartei in die Gruppe.

## Mitglieder importieren

Hat der Verein seine Mitglieder schon in einem anderen Programm oder in einer Tabelle, übernimmst du sie in der
Verwaltung unter „Import“. Dafür brauchst du die Rechte, Mitglieder zu bearbeiten und das Modul einzurichten.

1. Bis zu 20 CSV- oder Excel-Listen auf einmal hochladen. Tutti führt sie zu einer Person je Mitglied zusammen, über die
   Mitgliedsnummer oder über Name und Geburtsdatum.
2. Den Bericht prüfen: Er zeigt, was mit jeder Person geschieht. Spalten und Namen, die Tutti nicht kennt, ordnest du
   selbst zu. Bei ähnlichen Namen fragt Tutti nach.
3. Übernehmen. Wer schon in der Kartei ist, bekommt nur fehlende Angaben dazu, überschrieben wird nur auf Wunsch.
4. Auf Wunsch Fotos als ZIP-Datei nachreichen, jedes Bild heißt wie die Mitgliedsnummer.

Die Listen speichert Tutti nicht. Der Filter „Unvollständig“ der Mitgliederliste zeigt danach, wem noch Kontaktdaten fehlen.
Beiträge, Bankdaten und Mandate übernimmt der Import nicht, sie trägt der Kassier am Stammblatt ein.

## Beiträge einziehen

Beiträge zieht ein, wer das Recht für Beiträge und Bankdaten hat, von Anfang an ist das der Kassier. Tutti bucht nichts
selbst ab: Es erstellt eine Datei, die der Verein im Onlinebanking hochlädt und freigibt.

1. Der Mitgliederwart oder der Vorstand trägt in der Verwaltung unter „Beitragsarten“ die Gläubiger-ID und die IBAN des
   Vereins ein.
2. Unter „Beitragsläufe“ einen Lauf anlegen, mit Fälligkeit, Beitragsarten und Tag des Einzugs.
3. Die Vorschau prüfen. Sie zeigt je Zahler, was eingezogen wird, und warnt, etwa wenn eine IBAN fehlt oder ein Mandat
   fehlt oder verfallen ist. Einzelne Zahler lassen sich ausnehmen.
4. Den Lauf abschließen und die Datei bei der Bank hochladen, spätestens einen Bankarbeitstag vor dem Einzug. Danach
   lässt sich der Lauf nicht mehr ändern.
5. Die Mitglieder vorher über Betrag und Tag informieren, 14 Tage vor dem Einzug, wenn nichts anderes vereinbart ist.
6. Kommt eine Lastschrift zurück, trägst du Tag, Grund und Gebühr ein. Der Beitrag ist dann wieder offen, und der nächste
   Lauf kann ihn erneut einziehen.

Unter „Berechnete Beiträge“ stehen offene, bezahlte und erlassene Beiträge. Überweisungen und Barzahlungen trägst du
dort von Hand ein. Läuft auch die [Buchhaltung](/docs/buchhaltung/), entsteht beim Abschließen ein Vorschlag für die
Buchung.

## Weiterlesen

Die Funktionen des Moduls im Detail beschreibt die Seite
[Mitgliederverwaltung im Detail](/docs/referenz/server/funktionen-mitglieder/).
