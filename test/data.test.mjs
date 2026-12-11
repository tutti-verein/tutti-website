/**
 * Tests the content files in src/data/ beyond their schemas in src/lib/site-data.ts: ids are
 * unique, every screenshot is a file that sources.yaml copies (a missing one would silently drop
 * out of the page), every link to the documentation names a guide or a reference page, and
 * the store buttons stay hidden until there is a link.
 * Also checks the modules: every feature and screenshot names a module (or "allgemein"), every available
 * module has functions and a documentation area, every "area" of sources.yaml is a module.
 * Also checks the English side: titles in sources.yaml, English texts in site.yaml,
 * modules, features, apps and screenshots.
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
const modules = await yaml("src/data/modules.yaml");
const screenshots = await yaml("src/data/screenshots.yaml");
const faq = await yaml("src/data/faq.yaml");
const apps = await yaml("src/data/apps.yaml");
const site = await yaml("src/data/site.yaml");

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
  for (const [name, list] of Object.entries({ modules, features, screenshots, faq, apps })) {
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
  for (const feature of [...features, ...modules]) {
    if (feature.docs) assert.ok(docsPage(feature.docs), `${feature.id}: ${feature.docs} is no page`);
  }
});

test("features and screenshots belong to a known module", () => {
  const ids = new Set([...modules.map((module) => module.id), "allgemein"]);
  for (const entry of [...features, ...screenshots]) assert.ok(ids.has(entry.module), `${entry.id}: unknown module "${entry.module}"`);
  assert.ok(features.every((feature) => !("highlight" in feature)), "highlight is gone");
});

test("modules are available or planned, available ones have functions and a documentation area", () => {
  assert.deepEqual(modules.map((module) => module.id), ["noten", "inventar", "organisation", "mitglieder", "ausschuss", "buchhaltung"]);
  for (const module of modules) {
    assert.match(module.status, /^(available|planned)$/, module.id);
    const own = features.filter((feature) => feature.module === module.id);
    if (module.status === "available") {
      assert.ok(own.length > 0, `${module.id}: no functions`);
      assert.equal(module.docs, `/docs/${module.id}/`, `${module.id}: docs`);
      for (const lang of ["docs", "en/docs"]) {
        assert.ok(existsSync(fileURLToPath(new URL(`src/content/docs/${lang}/${module.id}/index.md`, ROOT))), `${module.id}: guide index in ${lang}`);
      }
    } else {
      assert.equal(own.length, 0, `${module.id}: planned modules have no functions`);
    }
  }
});

test("the pages with an area in sources.yaml name a module with an area guide", () => {
  const ids = new Set(modules.filter((module) => module.status === "available").map((module) => module.id));
  for (const source of sources) {
    for (const page of source.pages ?? []) {
      if (page.area) assert.ok(ids.has(page.area), `${source.key}/${page.to}: area "${page.area}" is no available module`);
    }
  }
});

test("store links are https or empty", () => {
  for (const app of apps) assert.match(app.url ?? "", /^(https:\/\/.+)?$/, app.id);
});

test("FAQ exists in German and English", () => {
  assert.ok(faq.some((entry) => (entry.lang ?? "de") === "de"));
  assert.ok(faq.some((entry) => entry.lang === "en"));
});

test("every reference page has an English title, grouped pages an English group", () => {
  for (const source of sources.filter((entry) => entry.english)) {
    for (const page of source.pages) {
      assert.ok(page.title_en, `${source.key}/${page.to}: title_en missing`);
      if (page.group) assert.ok(page.group_en, `${source.key}/${page.to}: group_en missing`);
    }
  }
});

test("site.yaml has English texts for every page element", () => {
  assert.ok(site.en.tagline && site.en.claim && site.en.description && site.en.stage.text);
  assert.equal(site.en.navigation.length, site.navigation.length);
  assert.equal(site.en.footer.length, site.footer.length);
});

test("every module, feature, app and screenshot has an English version", () => {
  for (const module of modules) assert.ok(module.en?.title && module.en?.summary, `${module.id}: English title or summary missing`);
  for (const feature of features) {
    const en = feature.en ?? {};
    assert.ok(en.title && en.summary, `${feature.id}: English title or summary missing`);
    assert.equal(en.points?.length ?? 0, (feature.points ?? []).length, `${feature.id}: English points differ in number`);
  }
  for (const app of apps) assert.ok(app.en?.name && app.en?.summary, `${app.id}: English name or summary missing`);
  for (const shot of screenshots) assert.ok(shot.en?.title && shot.en?.caption, `${shot.id}: English title or caption missing`);
});
