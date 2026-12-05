/**
 * Tests for scripts/lib/llms.mjs: addresses of the Markdown copies, the conversion of a built page
 * (project page and Starlight page) and the files llms.txt and llms-full.txt.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { linkOrder, llmsFull, llmsIndex, markdownHref, pageToMarkdown, sections } from "../scripts/lib/llms.mjs";

const ORIGIN = "https://example.org";

const PROJECT_PAGE = `<!doctype html><html lang="de"><head>
<title>Support | Tutti</title><meta name="description" content="Hilfe zu Tutti.">
</head><body><a class="skip-link" href="#inhalt">Zum Inhalt</a><nav><a href="/">Start</a></nav>
<main id="inhalt"><p class="eyebrow">Support</p><h1>Hilfe zu Tutti</h1>
<p><a class="button" href="/selbst-hosten/">Selbst hosten</a><a class="button" href="/docs/">Doku</a></p>
<div class="faq"><details><summary>Was kostet Tutti?</summary><p>Nichts.</p></details></div>
<figure><img class="shot__light" src="/generated/hell.png" alt="Noten"><img class="shot__dark" src="/generated/dunkel.png" alt="Noten"></figure>
<svg aria-hidden="true"><path d=""/></svg>
</main><footer><a href="/impressum/">Impressum</a></footer></body></html>`;

const DOCS_PAGE = `<!doctype html><html lang="de"><head>
<title>Im Verein | Tutti</title><meta name="description" content="Mit Tutti im Verein arbeiten.">
</head><body><nav class="sidebar"><div id="starlight__sidebar"><a href="/base/docs/">Überblick</a>
<a href="/base/docs/verein/#oben">Im Verein</a><a href="https://example.com/">extern</a></div></nav>
<main><div class="content-panel"><h1 id="_top">Im Verein</h1></div><div class="content-panel">
<div class="sl-markdown-content"><div class="sl-heading-wrapper"><h2 id="a">Aufgaben</h2><a class="sl-anchor-link" href="#a"><span class="sr-only">Abschnitt</span></a></div>
<table><thead><tr><th>Was</th><th>Wer</th></tr></thead><tbody><tr><td>Aufnehmen</td><td>Vorstand</td></tr></tbody></table>
<pre data-language="sh"><code><div class="ec-line"><span>docker</span><span> compose up</span></div></code></pre>
</div><footer><div class="pagination-links"><a href="/next/">Weiter</a></div></footer></div></main></body></html>`;

test("every page has its Markdown copy next to it", () => {
  assert.equal(markdownHref("/", "/"), "/index.md");
  assert.equal(markdownHref("/funktionen/", "/"), "/funktionen.md");
  assert.equal(markdownHref("/datenschutz/app/", "/"), "/datenschutz/app.md");
  assert.equal(markdownHref("/tutti-website/", "/tutti-website/"), "/tutti-website/index.md");
  assert.equal(markdownHref("/tutti-website", "/tutti-website/"), "/tutti-website/index.md");
  assert.equal(markdownHref("/tutti-website/docs/", "/tutti-website/"), "/tutti-website/docs.md");
});

test("a project page keeps its content and loses navigation, icons and duplicates", () => {
  const page = pageToMarkdown(PROJECT_PAGE, { origin: ORIGIN });
  assert.equal(page.title, "Support");
  assert.equal(page.description, "Hilfe zu Tutti.");
  assert.equal(page.lang, "de");
  assert.match(page.markdown, /^# Hilfe zu Tutti\n\n> Hilfe zu Tutti\.\n/);
  assert.equal(page.markdown.match(/^# /gm).length, 1, "one main heading");
  assert.ok(page.markdown.includes("[Selbst hosten](https://example.org/selbst-hosten/) [Doku](https://example.org/docs/)"));
  assert.ok(page.markdown.includes("**Was kostet Tutti?**\n\nNichts."));
  assert.ok(page.markdown.includes("![Noten](https://example.org/generated/hell.png)"));
  assert.ok(!page.markdown.includes("dunkel.png"), "the dark screenshot is the same picture");
  assert.ok(!page.markdown.includes("Impressum"), "no footer");
  assert.ok(!page.markdown.includes("Zum Inhalt"), "no skip link");
  assert.ok(!page.markdown.includes("Start"), "no navigation");
});

test("a Starlight page gives only its text with tables and code", () => {
  const page = pageToMarkdown(DOCS_PAGE, { origin: ORIGIN });
  assert.equal(page.title, "Im Verein");
  assert.match(page.markdown, /^# Im Verein\n\n> Mit Tutti im Verein arbeiten\.\n\n## Aufgaben\n/);
  assert.ok(page.markdown.includes("| Was | Wer |\n| - | - |\n| Aufnehmen | Vorstand |"), page.markdown);
  assert.ok(page.markdown.includes("```sh\ndocker compose up\n```"));
  assert.ok(!page.markdown.includes("Abschnitt"), "no anchor link");
  assert.ok(!page.markdown.includes("Weiter"), "no pagination");
});

test("redirects and pages without <main> are left out", () => {
  assert.equal(pageToMarkdown('<html><head><meta http-equiv="refresh" content="0;url=/"></head><body><main>x</main></body></html>', { origin: ORIGIN }), null);
  assert.equal(pageToMarkdown("<html><body><p>x</p></body></html>", { origin: ORIGIN }), null);
});

test("the order of a sidebar is read from its links", () => {
  assert.deepEqual(linkOrder(DOCS_PAGE, "#starlight__sidebar", "/base/"), ["docs/", "docs/verein/"]);
  assert.deepEqual(linkOrder(DOCS_PAGE, "#missing", "/base/"), []);
});

test("pages are grouped like the site, legal pages are optional", () => {
  const page = (route, lang = "de") => ({ route, lang });
  const groups = sections(
    [page("docs/referenz/server/api/"), page("impressum/"), page("en/support/", "en"), page("docs/verein/"), page("app/"), page("")],
    { order: ["", "app/", "docs/verein/"], legal: ["impressum/"] },
  );
  assert.deepEqual(
    groups.map((group) => [group.title, group.pages.map((entry) => entry.route)]),
    [
      ["Projekt", ["", "app/"]],
      ["Dokumentation", ["docs/verein/"]],
      ["Referenz", ["docs/referenz/server/api/"]],
      ["English", ["en/support/"]],
      ["Optional", ["impressum/"]],
    ],
  );
});

test("llms.txt lists every page with its description", () => {
  const head = { name: "Tutti", summary: "Vereinsverwaltung.", details: "Mehr unter llms-full.txt." };
  const text = llmsIndex(head, [
    { title: "Projekt", pages: [{ title: "Apps", description: "Die Apps.", url: "https://example.org/app.md" }] },
    { title: "Optional", pages: [{ title: "Impressum", description: "", url: "https://example.org/impressum.md" }] },
  ]);
  assert.equal(
    text,
    "# Tutti\n\n> Vereinsverwaltung.\n\nMehr unter llms-full.txt.\n\n## Projekt\n\n- [Apps](https://example.org/app.md): Die Apps.\n\n" +
      "## Optional\n\n- [Impressum](https://example.org/impressum.md)\n",
  );
});

test("llms-full.txt keeps one title and leaves code alone", () => {
  const head = { name: "Tutti", summary: "Vereinsverwaltung.", details: "" };
  const markdown = "# Betrieb\n\n## Start\n\n```sh\n# Kommentar\n```\n";
  const text = llmsFull(head, [{ title: "Doku", pages: [{ markdown, page: "https://example.org/docs/betrieb/" }] }]);
  assert.equal(text.match(/^# /gm).length, 2, "the title and the comment in the code block");
  assert.ok(text.includes("## Betrieb\n\n### Start"));
  assert.ok(text.includes("```sh\n# Kommentar\n```"));
  assert.ok(text.includes("Quelle: https://example.org/docs/betrieb/"));
});
