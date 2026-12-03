---
title: Apps einrichten
description: Die Apps von Tutti mit dem Server des Vereins verbinden.
sidebar:
  order: 0
  label: Einrichten
---

Die Apps für iPhone, iPad, Mac und Android verbinden sich mit dem Tutti-Server eures Vereins. Sie zeigen Noten,
Setlists und eure Mappe auch ohne Netz.

## Für Mitglieder

1. Im Browser bei Tutti anmelden und die eigene Profilseite öffnen.
2. Den QR-Code dort mit der App scannen. Die App übernimmt die Adresse des Servers.
3. In der App anmelden, wie im Browser über den Anmeldeanbieter des Vereins.

Ohne Kamera lässt sich die Adresse des Servers auch eintippen.

Wie ihr einen KI-Assistenten wie Claude mit Tutti verbindet, steht unter
[KI-Assistent verbinden](/docs/apps/ki-assistent/).

## Für Betreiber

Die Apps nutzen die JSON-API von Tutti. Sie ist nur eingeschaltet, wenn `OIDC_API_AUDIENCE` gesetzt ist. Ohne diese
Variable zeigt die Profilseite statt des QR-Codes den Hinweis, dass die App nicht eingeschaltet ist. Was der
Anmeldeanbieter für die Apps braucht, steht unter [API anmelden](/docs/referenz/server/api/anmelden/).
