---
title: Connect an AI assistant
description: Connect Claude, ChatGPT, and other AI assistants to Tutti through the MCP server.
sidebar:
  order: 1
---

Through the MCP server, an AI assistant works with Tutti, for example to search sheet music or record loans. It
signs in with your own account at your club's sign-in service and may do exactly what you yourself may do in Tutti.
The operator sets up the server, and it is optional.

## What you need

Your profile page in Tutti has a section called "Connect an AI assistant". There you will find:

- the server address and the client ID, both with a copy button,
- the assistants the club has set up access for ("Set up for", with an icon).

If the section is missing, the club has not enabled the MCP server. An assistant that is not listed there only
works if the operator has registered its redirect URI with the sign-in service.

In the examples below, `https://tutti.example.org/mcp` stands for your club's server address, for example Stadtkapelle
Beispielstadt.

## Through a gateway

Some clubs connect Tutti through an MCP gateway, such as LiteLLM. The profile page then says so explicitly and
shows no client ID, only Tutti's address in the gateway. Enter this address in the assistant. Sign-in runs
through the gateway, which knows the client ID itself. How you sign in there, for example whether you need your
own key, is something your operator will tell you.

## Claude in the browser and as a desktop app

Tested on December 2, 2026 with PocketID and Microsoft Entra ID.

1. Open Settings, choose "Connectors", then "Add custom connector".
2. Enter a name such as "Tutti" and the server address (`https://tutti.example.org/mcp`).
3. Open "Advanced settings" and enter the client ID. Leave the OAuth client secret empty.
4. Choose "Connect" and sign in with your own account.

## Claude Code

```sh
claude mcp add --transport http tutti https://tutti.example.org/mcp --client-id <Client-ID>
```

Then run `/mcp` in Claude Code and sign in.

The options depend on the version of Claude Code, so check them with `claude mcp add --help`. If the sign-in
service requires a fixed port for the redirect URI (PocketID compares it exactly), add
`--callback-port <port>`. The operator will tell you the port.

Claude Code has not been tested with Tutti yet.

## Other assistants

This applies to ChatGPT, Gemini, Microsoft Copilot, Le Chat, Perplexity, and other MCP clients:

1. Create a custom MCP server or connector and enter the server address.
2. Choose "Streamable HTTP" as the transport.
3. Set the authentication to OAuth with the client ID, without a client secret.
4. The assistant opens your club's sign-in. Sign in with your own account.

The menus are named differently depending on the assistant, so see its help for details.

## Good to know

- The assistant may do everything you may do in Tutti, including making changes.
- Changes appear in the history under your name.
- To disconnect, remove the connector or server in the assistant. Also sign out at the sign-in service or revoke
  access there.

## For operators

Setting up the MCP server is described under [AI assistants (MCP)](/en/docs/referenz/server/mcp/). That page also
covers `MCP_OIDC_CLIENT_ID`, `MCP_GATEWAY_URL`, and `MCP_ASSISTANTS`, which control the section on the profile
page.
