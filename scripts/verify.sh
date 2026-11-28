#!/bin/sh
# Checks everything that has to be green before a pull request: unit tests of the scripts, the
# sync of the reference pages, the Astro build and the tests of the built site. Used by the CI
# (.forgejo/workflows/test.yml) and by the stop hook of the Claude sessions.
#
# The reference pages are written as placeholders (SYNC_OFFLINE=1) unless SYNC_OFFLINE=0 or
# SYNC_LOCAL names a checkout, so the check needs no network and no release on GitHub. The site is
# built below a base path, so that a link without it fails the link test.
#
# Usage: sh scripts/verify.sh
#   SYNC_LOCAL="server=../Tutti"  take the reference pages from a local checkout
#   VERIFY_BASE_PATH=/            build at the root instead of /tutti-website/
set -eu

cd "$(dirname "$0")/.."

# step NAME: prints a heading for the next step, so a failure is easy to find in the log
step() {
  printf '\n== %s\n' "$1"
}

if [ ! -d node_modules ]; then
  step "npm ci"
  npm ci --no-audit --no-fund
fi

step "unit tests"
npm test

step "sync reference pages"
if [ -n "${SYNC_LOCAL:-}" ]; then
  SYNC_OFFLINE="${SYNC_OFFLINE:-0}" node scripts/sync-sources.mjs
else
  SYNC_OFFLINE="${SYNC_OFFLINE:-1}" node scripts/sync-sources.mjs
fi

# Both the build and the site tests read BASE_PATH and SITE_URL
BASE_PATH="${VERIFY_BASE_PATH:-/tutti-website/}"
SITE_URL="${SITE_URL:-https://example.org}"
export BASE_PATH SITE_URL

step "build (base $BASE_PATH)"
npx astro build

step "site tests"
npm run test:site

printf '\nverify: ok\n'
