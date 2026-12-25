---
title: Buchhaltung
description: Das Modul Buchhaltung von Tutti im Überblick - Buchungen und Belege, Bankabgleich, Auslagen, Spenden, Budget, Auswertungen und Kassenprüfung.
sidebar:
  order: 0
  label: Überblick
---

Das Modul **Buchhaltung** führt Einnahmen, Ausgaben und Belege des Vereins, vom Foto des Kassenzettels bis zum
Prüfbericht für die Mitgliederversammlung. Die Buchhaltung gehört dem Verein und läuft in genau einer Gruppe, der
führenden Gruppe. Wer Buchungen sieht, entscheiden die Rollen in dieser Gruppe.

## Was das Modul kann

- **Buchungen und Belege:** Einnahmen, Ausgaben und Umbuchungen erfassen, auf mehrere Konten aufteilen und mit Beleg
  buchen. Wiederkehrende Buchungen wie die Miete legt Tutti als Entwurf an.
- **Bankabgleich:** den Kontoauszug hochladen, als CAMT.053-Datei, CSV oder Aktivitätenbericht von PayPal. Tutti
  schlägt passende Buchungen vor, du bestätigst sie.
- **Vorschläge:** Käufe und Reparaturen aus Noten und Inventar und die Kassen von Veranstaltungen warten beim Kassier,
  mit Betrag und Beleg.
- **Auslagen:** Mitglieder reichen Belege ein, der Kassier gibt sie frei und erstellt eine SEPA-Datei für die
  Überweisungen.
- **Spenden:** Geldspenden, Sachspenden und Verzicht auf Erstattung, dazu Zuwendungsbestätigungen als PDF.
- **Budget:** das Jahr je Kostenstelle planen und Plan und Ist vergleichen, auch am Projekt.
- **Auswertungen:** Kassenbericht für die Mitgliederversammlung und Einnahmen und Ausgaben nach den steuerlichen
  Bereichen des Vereins, als PDF, Excel und CSV.
- **Festschreiben:** fertige Zeiträume endgültig abschließen. Fehler korrigiert danach nur noch ein Storno.
- **Kassenprüfung:** Die Kassenprüfer prüfen Stichproben am eigenen Gerät, stellen Rückfragen und erstellen den
  Prüfbericht.

Alle Funktionen stehen unter [Buchhaltung auf der Funktionsseite](/funktionen/#buchhaltung).

## Wer es benutzt

- **Der Kassier** bucht, gleicht die Bank ab, entscheidet über Auslagen und schreibt fest.
- **Die Kassenprüfer** sehen alles in der Buchhaltung und ändern nichts daran. Prüfen kann nur, wer selbst nicht bucht.
- **Der Vorstand** hat alle Rechte im Modul.
- **Das Organisationsteam** der führenden Gruppe sieht vom Budget die Summen je Kostenstelle, aber keine einzelne
  Buchung.
- **Mitglieder** der führenden Gruppe reichen eigene Auslagen ein und sehen nur diese. Für alle anderen trägt der Kassier
  die Auslage ein.

Was eine Rolle genau darf, steht unter [Rollen und Rechte](/docs/referenz/server/rollen-und-rechte/).

## Erste Schritte

1. Für Bankdaten setzt der Betreiber zuerst `DATA_ENCRYPTION_KEY`, siehe
   [Datenschutz für Betreiber](/docs/referenz/server/datenschutz/).
2. Das Modul „Buchhaltung“ in der Gruppe einschalten, die es führen soll. Bei neuen Gruppen ist es ausgeschaltet, und in
   den anderen Gruppen des Vereins ist der Schalter danach gesperrt.
3. In dieser Gruppe die Rollen „Kassier“ und „Kassenprüfer“ vergeben, siehe [Rollen vergeben](/docs/verein/rollen-vergeben/).
4. Die Startseite des Moduls zeigt unter „Erste Schritte“, was noch fehlt: Geschäftsjahr, Umsatzsteuerstatus,
   Kontenplan, Geldkonten und Anfangsbestände. Für den Kontenplan gibt es einen Auszug aus dem SKR 42 für Musikvereine.
5. Mit „Buchung erfassen“ die erste Buchung anlegen oder unter „Bankabgleich“ einen Kontoauszug einlesen.

## Eine Auslage einreichen

1. Unter „Für mich“ die Seite „Meine Auslagen“ öffnen und „Auslage einreichen“ wählen.
2. Den Beleg fotografieren oder hochladen, Betrag, Datum und Zweck eintragen.
3. Die IBAN angeben oder auf das Geld verzichten und es spenden.

Die Seite zeigt den Stand. Bis zur Freigabe kannst du die Auslage noch ändern oder löschen. Fehlt noch etwas, speicherst
du sie als Entwurf, den nur du siehst.

## Was Tutti nicht macht

- **Von selbst buchen:** Vorschläge, Bankregeln und wiederkehrende Buchungen bereiten nur vor. Gebucht wird erst, wenn
  jemand den Vorschlag oder Entwurf bucht.
- **Auf die Bank zugreifen:** Kontoauszüge lädst du hoch, Überweisungen und Lastschriften gibst du im Onlinebanking frei.
- **Steuerlich beraten:** Ob eine Spende abziehbar ist oder ein Konto passt, entscheidet der Verein. Kontenplan und
  Steuerschlüssel sollte vor dem ersten Abschluss jemand mit Steuerwissen ansehen.
- **Nach DATEV exportieren:** Die Auswertungen gibt es als PDF, Excel und CSV.

## Weiterlesen

Die Funktionen des Moduls im Detail beschreibt die Seite
[Buchhaltung im Detail](/docs/referenz/server/funktionen-buchhaltung/).
