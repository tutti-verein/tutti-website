/**
 * Tests scripts/lib/release-notes.mjs: release notes of GitHub releases become paragraphs, lists
 * and quotes with bold text, inline code and links, and no HTML from a release reaches the page.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { categoryIcon, inlineHtml, releaseBlocks } from "../scripts/lib/release-notes.mjs";

test("notes of a release become heading text, quote, list and paragraphs", () => {
  const body = [
    "> **Alpha:** Tutti is still in development.",
    "",
    "## Changes",
    "",
    "* Add setlist export",
    "* Fix login loop",
    "",
    "**Image**: `ghcr.io/owner/tutti:2026.11.10` (linux/amd64, linux/arm64)",
  ].join("\n");
  assert.deepEqual(releaseBlocks(body), [
    { type: "quote", items: ["<strong>Alpha:</strong> Tutti is still in development."] },
    { type: "h", items: ["Changes"] },
    { type: "ul", items: ["Add setlist export", "Fix login loop"] },
    { type: "p", items: ["<strong>Image</strong>: <code>ghcr.io/owner/tutti:2026.11.10</code> (linux/amd64, linux/arm64)"] },
  ]);
});

test("bare URLs become links without trailing punctuation", () => {
  assert.equal(
    inlineHtml("**Full changelog**: https://example.org/a/compare/1...2."),
    '<strong>Full changelog</strong>: <a href="https://example.org/a/compare/1...2">https://example.org/a/compare/1...2</a>.',
  );
});

test("quotes and angle brackets around a URL end it", () => {
  assert.equal(inlineHtml("<https://example.org>"), '&lt;<a href="https://example.org">https://example.org</a>&gt;');
  assert.equal(inlineHtml('"https://example.org/a?b=1&c=2"'), '&quot;<a href="https://example.org/a?b=1&amp;c=2">https://example.org/a?b=1&amp;c=2</a>&quot;');
  assert.equal(inlineHtml("**https://example.org**"), '<strong><a href="https://example.org">https://example.org</a></strong>');
});

test("code spans stay literal", () => {
  assert.equal(inlineHtml("`**not bold** https://example.org`"), "<code>**not bold** https://example.org</code>");
});

test("HTML in the notes is escaped", () => {
  assert.equal(inlineHtml('<script>alert("x")</script> **<b>**'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; <strong>&lt;b&gt;</strong>");
  assert.equal(inlineHtml('https://example.org/"onmouseover="x'), '<a href="https://example.org/">https://example.org/</a>&quot;onmouseover=&quot;x');
});

test("empty notes give no blocks", () => {
  assert.deepEqual(releaseBlocks(""), []);
  assert.deepEqual(releaseBlocks(undefined), []);
});

test("category headings get their icon, with or without emoji in the notes", () => {
  const expected = { type: "h", items: ["Bug fixes"], icon: "🐛" };
  assert.deepEqual(releaseBlocks("## Bug fixes"), [expected]);
  assert.deepEqual(releaseBlocks("## 🐛 Bug fixes"), [expected]);
  assert.deepEqual(releaseBlocks("### \u{1F41B}\uFE0F  bug fixes"), [{ ...expected, items: ["bug fixes"] }]);
  assert.deepEqual(releaseBlocks("## 🚨 Breaking changes")[0].icon, "🚨");
  assert.deepEqual(releaseBlocks("## Other")[0].icon, "🔧");
});

test("unknown headings keep their text and get no icon", () => {
  assert.deepEqual(categoryIcon("Changes"), { icon: undefined, text: "Changes" });
  assert.deepEqual(releaseBlocks("## 🎉 Party"), [{ type: "h", items: ["🎉 Party"] }]);
});
