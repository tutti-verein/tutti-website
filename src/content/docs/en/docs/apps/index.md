---
title: Set up the apps
description: Connect the Tutti apps to your club's server.
sidebar:
  order: 0
  label: Set up
---

The apps for iPhone, iPad, Mac, and Android connect to your club's Tutti server. They show sheet music,
setlists, and your folder even without a network connection.

## For members

1. Sign in to Tutti in the browser and open your own profile page.
2. Scan the QR code there with the app. The app picks up the server address.
3. Sign in to the app the same way as in the browser, through your club's sign-in provider.

Without a camera, you can also type in the server address.

To find out how to connect an AI assistant such as Claude to Tutti, see
[Connect an AI assistant](/en/docs/apps/ki-assistent/).

## For operators

The apps use Tutti's JSON API. It is only enabled when `OIDC_API_AUDIENCE` is set. Without this variable, the
profile page shows a note that the app is not enabled instead of the QR code. What the sign-in provider needs for
the apps is described under [Sign in to the API](/en/docs/referenz/server/api/anmelden/).
