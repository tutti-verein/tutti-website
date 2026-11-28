/**
 * Tests for src/plugins/base-links.mjs and scripts/lib/site.mjs: paths of the site get the base
 * path of GitHub Pages exactly once, everything else stays as written.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { basePath, siteUrl, withBase } from "../scripts/lib/site.mjs";
import baseLinks, { withBasePath } from "../src/plugins/base-links.mjs";

/**
 * Runs a function with some environment variables set and restores them afterwards.
 *
 * @param {Record<string, string | undefined>} values Variables to set, undefined removes one.
 * @param {() => void} run Code to run.
 * @returns {void}
 */
function withEnv(values, run) {
  const before = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("withBasePath adds the base to site paths only", () => {
  const base = "/tutti-website/";
  assert.equal(withBasePath("/docs/", base), "/tutti-website/docs/");
  assert.equal(withBasePath("/tutti-website/docs/", base), "/tutti-website/docs/");
  assert.equal(withBasePath("/tutti-website", base), "/tutti-website");
  assert.equal(withBasePath("//example.org/a", base), "//example.org/a");
  assert.equal(withBasePath("https://example.org/", base), "https://example.org/");
  assert.equal(withBasePath("verein/", base), "verein/");
  assert.equal(withBasePath("#anker", base), "#anker");
  assert.equal(withBasePath(undefined, base), undefined);
});

test("the plugin is left out at the root and sets href and src below a base", () => {
  assert.equal(baseLinks("/"), null);
  const plugin = baseLinks("/tutti-website/");
  assert.deepEqual(plugin.element.filter, ["a", "img", "source"]);
  const changes = [];
  const ctx = { setProperty: (node, key, value) => changes.push([key, value]) };
  plugin.element.visit({ properties: { href: "/docs/", src: "https://example.org/a.png" } }, ctx);
  plugin.element.visit({ properties: {} }, ctx);
  assert.deepEqual(changes, [["href", "/tutti-website/docs/"]]);
});

test("site address and base come from the environment", () => {
  withEnv({ SITE_URL: undefined, BASE_PATH: undefined }, () => {
    assert.equal(siteUrl(), "https://tutti-verein.app");
    assert.equal(basePath(), "/");
    assert.equal(withBase("/docs/"), "/docs/");
  });
  withEnv({ SITE_URL: "https://example.github.io/", BASE_PATH: "tutti-website" }, () => {
    assert.equal(siteUrl(), "https://example.github.io");
    assert.equal(basePath(), "/tutti-website/");
    assert.equal(withBase("docs/"), "/tutti-website/docs/");
  });
});
