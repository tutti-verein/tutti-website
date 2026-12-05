/**
 * Tests for scripts/lib/markdown.mjs: headings and anchors as GitHub makes them, cutting sections
 * out of a README and rewriting link targets without touching code.
 */

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import {
  cutSections,
  headings,
  isExternal,
  resolvePath,
  rewriteTargets,
  splitTarget,
  summary,
  takeTitle,
} from "../scripts/lib/markdown.mjs";

const README = await readFile(new URL("./fixtures/repo/README.md", import.meta.url), "utf8");

test("headings skip comments in code blocks and get GitHub anchors", () => {
  const found = headings(README).map((heading) => [heading.level, heading.slug]);
  assert.deepEqual(found, [
    [1, "beispiel"],
    [2, "installation"],
    [3, "voraussetzungen"],
    [2, "konfiguration"],
    [2, "intern"],
  ]);
});

test("headings with the same text get numbered anchors", () => {
  const slugs = headings("## Hinweis\n\n## Hinweis\n\n## Größe & Gewicht").map((heading) => heading.slug);
  assert.deepEqual(slugs, ["hinweis", "hinweis-1", "größe--gewicht"]);
});

test("takeTitle removes the first heading of level 1", () => {
  const { title, body } = takeTitle("# Anleitung\n\nText");
  assert.equal(title, "Anleitung");
  assert.equal(body.trim(), "Text");
});

test("a single section loses its own heading and moves deeper headings up", () => {
  const { text, slugs } = cutSections(README, ["Installation"]);
  assert.ok(!text.includes("## Installation"));
  assert.match(text, /^## Voraussetzungen$/m);
  assert.ok(text.includes("# Kein Kapitel"), "comment in code stays as it is");
  assert.ok(!text.includes("## Konfiguration"));
  assert.deepEqual(slugs, ["installation", "voraussetzungen"]);
});

test("several sections keep their headings in the given order", () => {
  const { text, slugs } = cutSections(README, ["Konfiguration", "Installation"]);
  assert.ok(text.indexOf("## Konfiguration") < text.indexOf("## Installation"));
  assert.ok(!text.includes("Intern"));
  assert.deepEqual(slugs, ["konfiguration", "installation", "voraussetzungen"]);
});

test("a missing section is an error", () => {
  assert.throws(() => cutSections(README, ["Gibt es nicht"]), /Gibt es nicht/);
});

test("paths resolve like on GitHub", () => {
  assert.equal(resolvePath("docs/api/README.md", "../screenshots/a.png"), "docs/screenshots/a.png");
  assert.equal(resolvePath("docs/guide.md", "/README.md"), "README.md");
  assert.equal(resolvePath("README.md", "./docs/guide.md"), "docs/guide.md");
  assert.deepEqual(splitTarget("a.md#b"), { path: "a.md", anchor: "b" });
  assert.deepEqual(splitTarget("#b"), { path: "", anchor: "b" });
  assert.ok(isExternal("https://example.org") && isExternal("mailto:a@example.org") && isExternal("//cdn"));
  assert.ok(!isExternal("docs/a.md"));
});

test("rewriteTargets changes links, images, references and HTML but not code", () => {
  const input = [
    "[A](a.md) ![B](b.png \"Titel\") `[C](c.md)` <img src=\"d.png\" alt=\"\">",
    "[ref]: e.md",
    "```",
    "[F](f.md)",
    "```",
  ].join("\n");
  const seen = [];
  const output = rewriteTargets(input, (target, kind) => {
    seen.push(`${kind}:${target}`);
    return `X/${target}`;
  });
  assert.deepEqual(seen.sort(), ["image:b.png", "image:d.png", "link:a.md", "link:e.md"]);
  assert.ok(output.includes("[A](X/a.md)"));
  assert.ok(output.includes('![B](X/b.png "Titel")'));
  assert.ok(output.includes("`[C](c.md)`"));
  assert.ok(output.includes('<img src="X/d.png"'));
  assert.ok(output.includes("[ref]: X/e.md"));
  assert.ok(output.includes("[F](f.md)"));
});

test("a linked image keeps both the image and the link", () => {
  const seen = [];
  const output = rewriteTargets("[![Logo](logo.png)](seite.md)", (target, kind) => {
    seen.push(`${kind}:${target}`);
    return `X/${target}`;
  });
  assert.equal(output, "[![Logo](X/logo.png)](X/seite.md)");
  assert.deepEqual(seen.sort(), ["image:logo.png", "link:seite.md"]);
});

test("every candidate of a srcset is rewritten", () => {
  const output = rewriteTargets('<img srcset="a.png 1x, b.png 2x" src="a.png">', (target) => `X/${target}`);
  assert.equal(output, '<img srcset="X/a.png 1x, X/b.png 2x" src="X/a.png">');
});

test("the summary is the first paragraph of prose, without marks", () => {
  const text = [
    "# Titel",
    "",
    ":::note[Hinweis]",
    "Nicht in der Beschreibung.",
    ":::",
    "",
    "```sh",
    "echo nein",
    "```",
    "",
    "- keine Liste",
    "",
    "Tutti liest **fett**, `Code` und [Links](https://example.org)",
    "über zwei Zeilen.",
    "",
    "Zweiter Absatz.",
  ].join("\n");
  assert.equal(summary(text), "Tutti liest fett, Code und Links über zwei Zeilen.");
  assert.equal(summary("| nur | Tabelle |\n|---|---|"), "");
  assert.equal(summary("**Nur fett**\n\nMit `METRICS_ENABLED=true` und snake_case_namen, **nicht** ins _Netz_."), "Mit METRICS_ENABLED=true und snake_case_namen, nicht ins Netz.");
});

test("a long summary is cut at a word with an ellipsis", () => {
  const long = "Wort ".repeat(60).trim();
  const result = summary(long, 30);
  assert.ok(result.length <= 30, result);
  assert.match(result, /^(Wort )+Wort…$/);
});
