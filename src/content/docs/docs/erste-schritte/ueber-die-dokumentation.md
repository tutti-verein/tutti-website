---
title: Über diese Dokumentation
description: Woher die Seiten kommen und wo Änderungen hingehören.
sidebar:
  order: 9
---

Die Dokumentation liegt im Repository [tutti-verein/tutti-website](https://github.com/tutti-verein/tutti-website)
und wird mit [Starlight](https://starlight.astro.build) gebaut. Sie besteht aus zwei Teilen:

- **Anleitungen** liegen als Markdown im Repository der Website unter `src/content/docs/docs/`.
- **Referenz** kommt aus den Repositories von Server und Apps. Welche Datei auf welcher Seite erscheint, steht in
  `sources.yaml` der Website. Beim Bau übernimmt die Website diese Dateien aus dem neuesten Release, Links zwischen
  ihnen führen auf die Seiten hier, Bilder werden mitkopiert.

Ein Fehler in einer Referenzseite wird deshalb im Repository behoben, aus dem sie stammt. Am Ende jeder Referenzseite steht,
aus welcher Datei sie stammt. Nach dem nächsten Release erscheint die Korrektur hier.

Die Suche oben durchsucht beide Teile. Sie läuft im Browser und schickt nichts an einen fremden Server.
