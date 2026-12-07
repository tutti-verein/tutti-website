/**
 * Tests for scripts/lib/i18n.mjs: the pairs of German and English pages and the choice of
 * English texts in data entries.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { PAGE_PAIRS, alternate, langOf, localized, normalize } from "../scripts/lib/i18n.mjs";

test("every project page has a counterpart in both directions", () => {
  for (const [de, en] of PAGE_PAIRS) {
    assert.equal(alternate(de, "en"), en);
    assert.equal(alternate(en, "de"), de);
    assert.equal(alternate(de, "de"), de);
    assert.equal(alternate(en, "en"), en);
  }
  assert.equal(alternate("/funktionen/", "en"), "/en/features/");
  assert.equal(alternate("/en/legal-notice/", "de"), "/impressum/");
  assert.equal(alternate("/en/privacy/app", "de"), "/datenschutz/app/");
});

test("the documentation keeps its path below /en/docs/", () => {
  assert.equal(alternate("/docs/", "en"), "/en/docs/");
  assert.equal(alternate("/docs/referenz/server/mcp/", "en"), "/en/docs/referenz/server/mcp/");
  assert.equal(alternate("/en/docs/verein/", "de"), "/docs/verein/");
  assert.equal(alternate("/docs/verein/#rollen", "en"), "/en/docs/verein/");
});

test("pages without counterpart give null", () => {
  assert.equal(alternate("/404/", "en"), null);
  assert.equal(alternate("/en/nothing/", "de"), null);
  assert.equal(alternate("/gibt-es-nicht/", "en"), null);
});

test("paths are normalized and the language follows the address", () => {
  assert.equal(normalize(""), "/");
  assert.equal(normalize("docs"), "/docs/");
  assert.equal(normalize("/a/b?x=1#y"), "/a/b/");
  assert.equal(langOf("/en"), "en");
  assert.equal(langOf("/en/support/"), "en");
  assert.equal(langOf("/endlich/"), "de");
});

test("localized replaces the fields of the English block and falls back to German", () => {
  const entry = { id: "noten", title: "Noten", summary: "Deutsch", points: ["a"], docs: "/docs/verein/", en: { title: "Scores", summary: "English" } };
  assert.deepEqual(localized(entry, "de"), { id: "noten", title: "Noten", summary: "Deutsch", points: ["a"], docs: "/docs/verein/" });
  assert.deepEqual(localized(entry, "en"), { id: "noten", title: "Scores", summary: "English", points: ["a"], docs: "/en/docs/verein/" });
  assert.equal(localized({ id: "x", title: "T" }, "en").title, "T");
  assert.equal(localized({ ...entry, en: { docs: "/en/docs/other/" } }, "en").docs, "/en/docs/other/");
});
