/**
 * Tests for scripts/sync-sources.mjs against the small repository in test/fixtures/repo: pages from
 * sections, links between copied pages, copied images and files, placeholder pages when a source
 * is unreachable, English pages and their placeholders (file missing or not fitting sources.yaml)
 * and the checks of sources.yaml. Every test writes into its own temporary folder.
 */

import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  DATA_DIR,
  DOCS_DIR,
  EN_DOCS_DIR,
  FILES_DIR,
  pageDescription,
  convertPage,
  linkTargets,
  loadSources,
  parseOptions,
  readOptional,
  sync,
} from "../scripts/sync-sources.mjs";

const FIXTURE = fileURLToPath(new URL("./fixtures/repo", import.meta.url));
const SOURCES = `sources:
  - key: beispiel
    label: Beispiel
    repo: example/beispiel
    ref: latest-release
    releases: true
    english: true
    pages:
      - to: installation
        title: Installation
        title_en: Installation guide
        from: README.md
        en_from: docs/en/readme.md
        sections: [Installation]
        sections_en: [Installation]
      - to: konfiguration
        title: Konfiguration
        title_en: Configuration
        from: README.md
        en_from: docs/en/config.md
        sections: [Konfiguration]
      - to: weiteres/anleitung
        title: Anleitung
        from: docs/guide.md
        group: Weiteres
        group_en: More
    files: [docs/data.json]
`;
const roots = [];
const quiet = { log() {}, warn() {} };

/**
 * Creates an empty website root with the given sources.yaml.
 *
 * @param {string} sources Content of sources.yaml.
 * @returns {Promise<string>} Path of the root.
 */
async function siteRoot(sources = SOURCES) {
  const root = await mkdtemp(path.join(os.tmpdir(), "tutti-website-sync-"));
  roots.push(root);
  await writeFile(path.join(root, "sources.yaml"), sources);
  return root;
}

/**
 * Reads a generated page of the source "beispiel".
 *
 * @param {string} root Website root.
 * @param {string} to Address below the source.
 * @param {"de" | "en"} lang Language of the page.
 * @returns {Promise<string>} Content of index.md.
 */
function page(root, to, lang = "de") {
  return readFile(path.join(root, lang === "en" ? EN_DOCS_DIR : DOCS_DIR, "beispiel", to, "index.md"), "utf8");
}

after(async () => {
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

test("a local checkout becomes pages with links to the website", async () => {
  const root = await siteRoot();
  const options = { ...parseOptions([], {}), root, local: new Map([["beispiel", FIXTURE]]) };
  const { missing } = await sync(options, quiet);
  assert.deepEqual(missing, []);

  const installation = await page(root, "installation");
  assert.match(installation, /^title: "Installation"$/m);
  assert.match(installation, /^description: "Siehe Konfiguration und die Anleitung\. Die Lizenz bleibt auf GitHub, das Schema wird kopiert\."$/m);
  assert.match(installation, /^source:\n {2}repo: "example\/beispiel"\n {2}file: "README\.md"\n {2}ref: "lokal"\n {2}url: "https:\/\/github\.com\/example\/beispiel\/blob\/HEAD\/README\.md"$/m);
  assert.doesNotMatch(installation, /banner/);
  assert.ok(installation.includes("[Konfiguration](/docs/referenz/beispiel/konfiguration/)"), "anchor of a one-section page is the page");
  assert.ok(installation.includes("[Anleitung](/docs/referenz/beispiel/weiteres/anleitung/#zweiter-teil)"));
  assert.ok(installation.includes("[Lizenz](https://github.com/example/beispiel/blob/HEAD/LICENSE)"));
  assert.ok(installation.includes("[Schema](/generated/beispiel/docs/data.json)"));
  assert.ok(installation.includes("![Logo](/generated/beispiel/docs/logo.png)"));
  assert.ok(installation.includes("`[kein](link.md)`"));
  assert.ok(installation.includes("cat [nicht](ersetzen.md)"));
  assert.ok(!installation.includes("Intern"));

  const guide = await page(root, "weiteres/anleitung");
  assert.ok(guide.includes("[Installation](/docs/referenz/beispiel/installation/)"));
  assert.ok(guide.includes("[Voraussetzungen](/docs/referenz/beispiel/installation/#voraussetzungen)"));
  assert.ok(guide.includes('<img src="/generated/beispiel/docs/logo.png"'));
  assert.ok(!guide.includes("# Anleitung"), "title comes from sources.yaml, not from the file");

  await stat(path.join(root, FILES_DIR, "beispiel/docs/data.json"));
  await stat(path.join(root, FILES_DIR, "beispiel/docs/logo.png"));
  const state = JSON.parse(await readFile(path.join(root, DATA_DIR, "sources.json"), "utf8"));
  assert.equal(state[0].status, "ok");
  assert.equal(state[0].pages[2].group, "Weiteres");
  assert.deepEqual(JSON.parse(await readFile(path.join(root, DATA_DIR, "releases.json"), "utf8")), []);
});

test("English files become English pages, a missing one a placeholder without strict failure", async () => {
  const root = await siteRoot();
  const warnings = [];
  const options = { ...parseOptions(["--strict"], {}), root, local: new Map([["beispiel", FIXTURE]]) };
  const { missing } = await sync(options, { log() {}, warn: (line) => warnings.push(line) });
  assert.deepEqual(missing, [], "a missing English file is no missing source");
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /^::warning::beispiel: 1 of 3 English pages not found.*konfiguration/);

  const installation = await page(root, "installation", "en");
  assert.match(installation, /^title: "Installation guide"$/m);
  assert.match(installation, /^description: "See Configuration and the Guide\./m);
  assert.match(installation, /file: "docs\/en\/readme\.md"/);
  assert.ok(installation.includes("[Guide](/en/docs/referenz/beispiel/weiteres/anleitung/#second-part)"));
  assert.ok(installation.includes("[Configuration](/en/docs/referenz/beispiel/konfiguration/)"), "no anchor on a page that is not translated yet");
  assert.ok(installation.includes("[license](https://github.com/example/beispiel/blob/HEAD/LICENSE)"));
  assert.ok(installation.includes("[schema](/generated/beispiel/docs/data.json)"));
  assert.ok(installation.includes("![Logo](/generated/beispiel/docs/logo.png)"), "images are shared with the German pages");
  assert.ok(installation.includes("`[no](link.md)`"));
  assert.ok(!installation.includes("Internal"));

  // docs/guide.md becomes docs/en/guide.md without en_from
  const guide = await page(root, "weiteres/anleitung", "en");
  assert.match(guide, /^title: "Anleitung"$/m, "no title_en: the German title");
  assert.ok(guide.includes("[installation](/en/docs/referenz/beispiel/installation/)"));
  assert.ok(guide.includes("[requirements](/en/docs/referenz/beispiel/installation/#requirements)"));
  assert.ok(guide.includes('<img src="/generated/beispiel/docs/logo.png"'));

  const placeholder = await page(root, "konfiguration", "en");
  assert.match(placeholder, /^title: "Configuration"$/m);
  assert.match(placeholder, /pagefind: false/);
  assert.match(placeholder, /Not translated yet/);
  assert.ok(placeholder.includes("[German version](/docs/referenz/beispiel/konfiguration/)"));

  // The German pages link the German pages, as before
  assert.ok((await page(root, "installation")).includes("](/docs/referenz/beispiel/konfiguration/)"));
  const state = JSON.parse(await readFile(path.join(root, DATA_DIR, "sources.json"), "utf8"));
  assert.deepEqual(state[0].english_missing, ["konfiguration"]);
  assert.equal(state[0].pages[2].route_en, "/en/docs/referenz/beispiel/weiteres/anleitung/");
});

test("without english: true every page is an English placeholder", async () => {
  const root = await siteRoot(SOURCES.replace("    english: true\n", ""));
  const options = { ...parseOptions([], {}), root, local: new Map([["beispiel", FIXTURE]]) };
  assert.deepEqual((await sync(options, quiet)).missing, []);
  assert.match(await page(root, "installation", "en"), /Not translated yet/);
});

test("an English file without the expected heading only turns its English page into a placeholder", async () => {
  const root = await siteRoot(SOURCES.replace("sections_en: [Installation]", "sections_en: [Setup]"));
  const warnings = [];
  const options = { ...parseOptions(["--strict"], {}), root, local: new Map([["beispiel", FIXTURE]]) };
  const { missing } = await sync(options, { log() {}, warn: (line) => warnings.push(line) });
  assert.deepEqual(missing, [], "the source is not missing");
  assert.ok(warnings.some((line) => /^::warning::beispiel: English page installation not copied \(.*Setup.*\), placeholder written$/.test(line)), warnings.join("\n"));

  const german = await page(root, "installation");
  assert.match(german, /^title: "Installation"$/m);
  assert.doesNotMatch(german, /Noch nicht übernommen/);
  const english = await page(root, "installation", "en");
  assert.match(english, /^title: "Installation guide"$/m);
  assert.match(english, /Not translated yet/);
  assert.match(await page(root, "weiteres/anleitung", "en"), /^title: "Anleitung"$/m);
  assert.doesNotMatch(await page(root, "weiteres/anleitung", "en"), /Not translated yet/);

  const state = JSON.parse(await readFile(path.join(root, DATA_DIR, "sources.json"), "utf8"));
  assert.equal(state[0].status, "ok");
  assert.deepEqual(state[0].english_missing, ["konfiguration", "installation"]);
});

test("a missing image of an English text only turns its English page into a placeholder", async () => {
  const fixture = await mkdtemp(path.join(os.tmpdir(), "tutti-website-repo-"));
  roots.push(fixture);
  await cp(FIXTURE, fixture, { recursive: true });
  const readme = path.join(fixture, "docs/en/readme.md");
  await writeFile(readme, (await readFile(readme, "utf8")).replace("../logo.png", "../missing.png"));
  const root = await siteRoot();
  const options = { ...parseOptions(["--strict"], {}), root, local: new Map([["beispiel", fixture]]) };
  assert.deepEqual((await sync(options, quiet)).missing, []);
  assert.match(await page(root, "installation", "en"), /Not translated yet/);
  assert.match(await page(root, "installation"), /!\[Logo\]\(\/generated\/beispiel\/docs\/logo\.png\)/);
  await stat(path.join(root, FILES_DIR, "beispiel/docs/logo.png"));
});

test("readOptional treats only a missing file as missing", async () => {
  const failing = (message) => ({ readText: async () => { throw new Error(message); } });
  assert.equal(await readOptional(failing("https://raw.githubusercontent.com/x/y/v1/docs/en/a.md: HTTP 404"), "docs/en/a.md"), null);
  await assert.rejects(readOptional(failing("https://raw.githubusercontent.com/x/y/v1/docs/en/a.md: HTTP 500"), "docs/en/a.md"), /HTTP 500/);
  assert.equal(await readOptional({ readText: async () => "Text" }, "docs/en/a.md"), "Text");
});

test("offline every page becomes a placeholder outside the search", async () => {
  const root = await siteRoot();
  const warnings = [];
  const options = { ...parseOptions(["--offline"], {}), root };
  const { missing } = await sync(options, { log() {}, warn: (line) => warnings.push(line) });
  assert.deepEqual(missing, ["beispiel"]);
  assert.match(warnings[0], /^::warning::beispiel/);
  for (const to of ["installation", "konfiguration", "weiteres/anleitung"]) {
    const text = await page(root, to);
    assert.match(text, /pagefind: false/);
    assert.match(text, /Noch nicht übernommen/);
    assert.match(text, /^description: ".+: Referenz aus example\/beispiel, beim letzten Bau nicht erreichbar\."$/m);
    const english = await page(root, to, "en");
    assert.match(english, /pagefind: false/);
    assert.match(english, /Not copied yet/);
  }
  const state = JSON.parse(await readFile(path.join(root, DATA_DIR, "sources.json"), "utf8"));
  assert.equal(state[0].status, "missing");
});

test("a broken source leaves no half copy behind", async () => {
  const root = await siteRoot(SOURCES.replace("sections: [Konfiguration]", "sections: [Gibt es nicht]"));
  const options = { ...parseOptions([], {}), root, local: new Map([["beispiel", FIXTURE]]) };
  const { missing } = await sync(options, quiet);
  assert.deepEqual(missing, ["beispiel"]);
  assert.match(await page(root, "installation"), /Noch nicht übernommen/);
  await assert.rejects(stat(path.join(root, FILES_DIR, "beispiel")));
  assert.match(await page(root, "installation", "en"), /Not copied yet/);
});

test("files outside the checkout are refused", async () => {
  const root = await siteRoot(SOURCES.replace("files: [docs/data.json]", "files: [../../package.json]"));
  const options = { ...parseOptions([], {}), root, local: new Map([["beispiel", FIXTURE]]) };
  assert.deepEqual((await sync(options, quiet)).missing, ["beispiel"]);
});

test("sources.yaml is checked", async () => {
  const cases = [
    [SOURCES.replace("    repo: example/beispiel\n", ""), /lacks "repo"/],
    [SOURCES.replace("key: beispiel", "key: Bei Spiel"), /not a slug/],
    [SOURCES.replace("to: konfiguration", "to: installation"), /twice/],
    [SOURCES.replace("to: konfiguration", "to: ../konfiguration"), /not a path/],
    [SOURCES.replace("sections_en: [Installation]", "sections_en: Installation"), /"sections_en" of "beispiel\/installation" is no list of texts/],
    [SOURCES.replace("sections_en: [Installation]", "sections_en: [1]"), /"sections_en" .* is no list of texts/],
    [SOURCES.replace("    label: Beispiel\n", "    label: Beispiel\n    label_en: [Example]\n"), /"label_en" of "beispiel" is no text/],
    [SOURCES.replace("        sections: [Installation]\n", "        sections: [Installation]\n        area: Not A Module\n"), /"area" of "beispiel\/installation" is no module id/],
    [SOURCES.replace("        group: Weiteres\n", "        group: Weiteres\n        area: noten\n"), /has "area" and "group"/],
  ];
  for (const [content, error] of cases) {
    await assert.rejects(loadSources(await siteRoot(content)), error);
  }
});

test("the state lists the area of a page", async () => {
  const root = await siteRoot(SOURCES.replace("        sections: [Installation]\n", "        sections: [Installation]\n        area: noten\n"));
  const options = { ...parseOptions([], {}), root, local: new Map([["beispiel", FIXTURE]]) };
  await sync(options, quiet);
  const state = JSON.parse(await readFile(path.join(root, "src/data/generated/sources.json"), "utf8"));
  assert.deepEqual(state[0].pages.map((page) => page.area), ["noten", null, null]);
});

test("options come from the command line and the environment", () => {
  const options = parseOptions(["--strict", "--local", "a=/tmp/a"], { SYNC_OFFLINE: "1", SYNC_LOCAL: "b=/tmp/b" });
  assert.equal(options.offline, true);
  assert.equal(options.strict, true);
  assert.deepEqual([...options.local], [["b", "/tmp/b"], ["a", "/tmp/a"]]);
  assert.throws(() => parseOptions(["--local", "ohne-ordner"], {}), /expects/);
  assert.throws(() => parseOptions(["--gibt-es-nicht"], {}), /unknown option/);
});

test("anchors follow the numbering of the page, not of the whole file", () => {
  const text = [
    "# Titel",
    "",
    "## Erstens",
    "",
    "### Beispiel",
    "",
    "## Zweitens",
    "",
    "### Beispiel",
    "",
    "Siehe [das erste](#beispiel), [das zweite](#beispiel-1), [Zweitens](#zweitens) und [100%](100%.md).",
  ].join("\n");
  const source = {
    key: "q",
    repo: "example/q",
    pages: [
      { to: "eins", title: "Erstens", from: "README.md", sections: ["Erstens"] },
      { to: "zwei", title: "Zweitens", from: "README.md", sections: ["Zweitens"] },
      { to: "ganz", title: "Ganz", from: "docs/ganz.md" },
    ],
  };
  const texts = new Map([["README.md", text], ["docs/ganz.md", "# Ganz\n\n## Teil\n"]]);
  const targets = linkTargets(source, texts);
  assert.equal(targets.get("README.md#beispiel"), "/docs/referenz/q/eins/#beispiel");
  assert.equal(targets.get("README.md#beispiel-1"), "/docs/referenz/q/zwei/#beispiel");
  assert.equal(targets.get("README.md#zweitens"), "/docs/referenz/q/zwei/");
  assert.equal(targets.get("docs/ganz.md#ganz"), "/docs/referenz/q/ganz/");
  assert.equal(targets.get("docs/ganz.md#teil"), "/docs/referenz/q/ganz/#teil");

  const body = convertPage({ source, targets, images: new Set(), linkRef: "v1" }, source.pages[1], text);
  assert.ok(body.includes("[das erste](/docs/referenz/q/eins/#beispiel)"));
  assert.ok(body.includes("[das zweite](/docs/referenz/q/zwei/#beispiel)"));
  assert.ok(body.includes("[100%](https://github.com/example/q/blob/v1/100%.md)"), "a broken escape stays as written");
});

test("a page without a usable first paragraph gets a description naming its source", () => {
  const page = { title: "Konfiguration" };
  const source = { repo: "example/beispiel" };
  assert.equal(pageDescription("| A | B |\n|---|---|", page, source), "Konfiguration: Referenz aus example/beispiel.");
  assert.equal(pageDescription("Kurz.", page, source), "Konfiguration: Referenz aus example/beispiel.");
  assert.equal(pageDescription("Ein Absatz, der lang genug ist.", page, source), "Ein Absatz, der lang genug ist.");
});
