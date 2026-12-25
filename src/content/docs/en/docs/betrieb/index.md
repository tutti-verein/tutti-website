---
title: Operations
description: Install, update, and back up Tutti on your own server.
sidebar:
  order: 0
  label: Overview
---

Tutti runs as a Docker image together with Postgres. An installation belongs to one club and has exactly one
sign-in provider.

## The path to your own installation

If your reverse proxy and sign-in provider are already running, the
[quick start](/en/docs/referenz/server/schnellstart/) starts the app and Postgres with Compose in a few steps. The
following steps are the more detailed route.

1. **Create the stack** as described in [Running with Docker](/en/docs/referenz/server/betrieb-mit-docker/).
2. **Configure** as described in [Configuration](/en/docs/referenz/server/konfiguration/). Secrets never belong in
   the `.env`.
3. **Connect sign-in** as described in [Setting up sign-in](/en/docs/referenz/server/anmeldung/), and for the apps
   also [Sign in to the API](/en/docs/referenz/server/api/anmelden/).
4. **Create groups** as app admin and add the board, see
   [Add members](/en/docs/verein/mitglieder-aufnehmen/).

To use bank data in the member records or the accounting, set `DATA_ENCRYPTION_KEY` first. Tutti runs without the key, but the bank data
stays locked. How to create it and why it must never be lost is described in
[Data protection for operators](/en/docs/referenz/server/datenschutz/).

Docker Compose is the recommended way. For Kubernetes, the repository contains a
[Helm chart](https://github.com/tutti-verein/tutti/tree/HEAD/deploy/helm) as an example.

## Day-to-day operations

- New versions are listed under [News](/en/news/). Read the changes before updating.
- How to back up and restore is described in
  [Backup and updates](/en/docs/referenz/server/sicherung-und-updates/), including continuous backup with WAL-G.
- Which measures, retention periods and documents belong to data protection is described in
  [Data protection for operators](/en/docs/referenz/server/datenschutz/).
- Metrics for Prometheus and the log format are described under
  [Metrics and logs](/en/docs/referenz/server/metriken-und-logs/).
