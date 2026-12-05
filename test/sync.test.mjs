/**
 * Tests for scripts/sync-sources.mjs against the small repository in test/fixtures/repo: pages from
 * sections, links between copied pages, copied images and files, placeholder pages when a source
 * is unreachable and the checks of sources.yaml. Every test writes into its own temporary folder.
 */

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  DATA_DIR,
  DOCS_DIR,
  FILES_DIR,
  pageDescription,
  convertPage,
  linkTargets,
  loadSources,
  parseOptions,
  sync,
} from "../scripts/sync-sources.mjs";

const FIXTURE = fileURLToPath(new URL("./fixtures/repo", import.meta.url));
const SOURCES = `sources:
  - key: beispiel
    label: Beispiel
    repo: example/beispiel
    ref: latest-release
    releases: true
    pages:
      - to: installation
        title: Installation
        from: README.md
        sections: [Installation]
      - to: konfiguration
        title: Konfiguration
        from: README.md
        sections: [Konfiguration]
      - to: weiteres/anleitung
        title: Anleitung
        from: docs/guide.md
        group: Weiteres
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
 * @returns {Promise<string>} Content of index.md.
 */
function page(root, to) {
  return readFile(path.join(root, DOCS_DIR, "beispiel", to, "index.md"), "utf8");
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
  ];
  for (const [content, error] of cases) {
    await assert.rejects(loadSources(await siteRoot(content)), error);
  }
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
