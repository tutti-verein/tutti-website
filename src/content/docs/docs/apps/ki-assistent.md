---
title: KI-Assistent verbinden
description: Claude, ChatGPT und andere KI-Assistenten über den MCP-Server mit Tutti verbinden.
sidebar:
  order: 1
---

Über den MCP-Server arbeitet ein KI-Assistent mit Tutti, etwa Noten suchen oder Ausleihen verbuchen. Er meldet sich mit
deinem eigenen Konto beim Anmeldedienst des Vereins an und darf genau das, was du selbst in Tutti darfst. Den Server
richtet der Betreiber ein, das ist optional.

## Was du brauchst

Auf deiner Profilseite in Tutti steht der Abschnitt „KI-Assistent verbinden“. Dort findest du:

- die Serveradresse und die Client-ID, beide mit Kopier-Knopf,
- die Assistenten, für die der Verein den Zugang eingerichtet hat („Eingerichtet für“, mit Icon).

Fehlt der Abschnitt, hat der Verein den MCP-Server nicht eingeschaltet. Ein Assistent, der dort nicht steht,
funktioniert nur, wenn der Betreiber seine Rücksprungadresse beim Anmeldedienst eingetragen hat.

In den Beispielen unten steht `https://tutti.example.org/mcp` für die Serveradresse deines Vereins, etwa der
Stadtkapelle Beispielstadt.

## Über ein Gateway

Manche Vereine binden Tutti über ein MCP-Gateway an, etwa LiteLLM. Die Profilseite sagt das dann ausdrücklich und
zeigt keine Client-ID, nur die Adresse von Tutti im Gateway. Trag diese Adresse im Assistenten ein. Die Anmeldung
läuft über das Gateway, die Client-ID kennt es selbst. Wie du dich dort anmeldest, etwa ob du einen eigenen Schlüssel
brauchst, sagt dir der Betreiber.

## Claude im Browser und als Desktop-App

Geprüft am 02.12.2026 mit PocketID und Microsoft Entra ID.

1. Einstellungen öffnen, „Connectors“ wählen, dann „Eigenen Connector hinzufügen“.
2. Als Name zum Beispiel „Tutti“ eintragen, dazu die Serveradresse (`https://tutti.example.org/mcp`).
3. „Erweiterte Einstellungen“ öffnen und die Client-ID eintragen. Das OAuth-Client-Secret bleibt leer.
4. „Verbinden“ wählen und mit dem eigenen Konto anmelden.

## Claude Code

```sh
claude mcp add --transport http tutti https://tutti.example.org/mcp --client-id <Client-ID>
```

Danach in Claude Code `/mcp` aufrufen und anmelden.

Die Optionen hängen von der Version von Claude Code ab, prüf sie mit `claude mcp add --help`. Verlangt der
Anmeldedienst einen festen Port für die Rücksprungadresse (PocketID vergleicht ihn genau), kommt
`--callback-port <Port>` dazu. Den Port nennt der Betreiber.

Claude Code ist mit Tutti noch nicht geprüft.

## Andere Assistenten

Das gilt für ChatGPT, Gemini, Microsoft Copilot, Le Chat, Perplexity und andere MCP-Clients:

1. Einen eigenen MCP-Server bzw. Connector anlegen und die Serveradresse eintragen.
2. Als Transport „Streamable HTTP“ wählen.
3. Als Anmeldung OAuth mit der Client-ID einstellen, ohne Client-Secret.
4. Der Assistent öffnet die Anmeldung des Vereins. Melde dich mit deinem eigenen Konto an.

Die Menüs heißen je nach Assistent anders, Details stehen in dessen Hilfe.

## Gut zu wissen

- Der Assistent darf alles, was du in Tutti darfst, auch Änderungen vornehmen.
- Änderungen stehen im Protokoll unter deinem Namen.
- Zum Trennen entfernst du den Connector bzw. Server im Assistenten. Melde dich zusätzlich beim Anmeldedienst ab oder
  widerrufe dort den Zugriff.

## Für Betreiber

Die Einrichtung des MCP-Servers steht unter [KI-Assistenten (MCP)](/docs/referenz/server/mcp/). Dort stehen auch
`MCP_OIDC_CLIENT_ID`, `MCP_GATEWAY_URL` und `MCP_ASSISTANTS`, die den Abschnitt auf der Profilseite steuern.
