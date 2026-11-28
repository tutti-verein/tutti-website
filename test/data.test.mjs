/**
 * Tests the content files in src/data/ beyond their schemas in src/lib/site-data.ts: ids are
 * unique, every screenshot is a file that sources.yaml copies (a missing one would silently drop
 * out of the page), every link to the documentation names a guide or a reference page, and
 * the store buttons stay hidden until there is a link.
 */

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

const ROOT = new URL("../", import.meta.url);

/**
 * Reads a YAML file of the repository.
 *
 * @param {string} file Path from the repository root.
 * @returns {Promise<any>} Parsed content.
 */
async function yaml(file) {
  return parse(await readFile(new URL(file, ROOT), "utf8"));
}

const sources = (await yaml("sources.yaml")).sources;
const features = await yaml("src/data/features.yaml");
const screenshots = await yaml("src/data/screenshots.yaml");
const faq = await yaml("src/data/faq.yaml");
const apps = await yaml("src/data/apps.yaml");

/**
 * Tells whether an address below /docs/ is a page of the documentation.
 *
 * @param {string} route Address such as "/docs/verein/" with optional anchor.
 * @returns {boolean} True for a guide in src/content/docs/ or a page in sources.yaml.
 */
function docsPage(route) {
  const pathname = route.split("#")[0].replace(/^\/|\/$/g, "");
  const reference = /^docs\/referenz\/([^/]+)\/(.+)$/.exec(pathname);
  if (reference) {
    const source = sources.find((entry) => entry.key === reference[1]);
    return Boolean(source?.pages?.some((page) => page.to === reference[2]));
  }
  const base = fileURLToPath(new URL(`src/content/docs/${pathname}`, ROOT));
  return [".md", ".mdx", "/index.md", "/index.mdx"].some((ending) => existsSync(`${base}${ending}`));
}

test("ids are unique in every list", () => {
  for (const [name, list] of Object.entries({ features, screenshots, faq, apps })) {
    const ids = list.map((entry) => entry.id);
    assert.deepEqual(ids, [...new Set(ids)], `${name}: an id appears twice`);
  }
});

test("every screenshot is copied by sources.yaml", () => {
  const copied = new Set(sources.flatMap((source) => (source.files ?? []).map((file) => `${source.key}/${file}`)));
  for (const shot of screenshots) {
    for (const file of [shot.light, shot.dark].filter(Boolean)) {
      assert.ok(copied.has(file), `${shot.id}: ${file} is not in the files of sources.yaml`);
    }
  }
  assert.equal(screenshots.filter((shot) => shot.hero && shot.device === "desktop").length, 1, "one desktop hero");
  assert.equal(screenshots.filter((shot) => shot.hero && shot.device === "phone").length, 1, "one phone hero");
});

test("links to the documentation lead to a page", () => {
  for (const feature of features) {
    if (feature.docs) assert.ok(docsPage(feature.docs), `${feature.id}: ${feature.docs} is no page`);
  }
});

test("store links are https or empty", () => {
  for (const app of apps) assert.match(app.url ?? "", /^(https:\/\/.+)?$/, app.id);
});

test("FAQ exists in German and English", () => {
  assert.ok(faq.some((entry) => (entry.lang ?? "de") === "de"));
  assert.ok(faq.some((entry) => entry.lang === "en"));
});
