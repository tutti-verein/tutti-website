/**
 * Tests the built site in dist/ (run after "npm run build"): the pages that app stores and the
 * law need exist at their fixed addresses, every internal link and image leads to a file of the
 * build, and no page loads anything from another server. BASE_PATH must be the same as for the
 * build; scripts/verify.sh builds below a base path so that a link without it shows up here.
 */

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

import { basePath } from "../../scripts/lib/site.mjs";

const DIST = fileURLToPath(new URL("../../dist/", import.meta.url));
const BASE = basePath();

// Addresses that stand in store entries and on printed material, they never change
const REQUIRED = [
  "",
  "docs/",
  "app/",
  "funktionen/",
  "selbst-hosten/",
  "support/",
  "en/support/",
  "impressum/",
  "datenschutz/",
  "datenschutz/app/",
  "en/privacy/app/",
  "neuigkeiten/",
];

/**
 * Lists all files below a folder.
 *
 * @param {string} dir Folder.
 * @returns {Promise<string[]>} Paths relative to the folder.
 */
async function files(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)));
}

/**
 * Finds the file in dist/ that answers a path of the site, like GitHub Pages does.
 *
 * @param {string} pathname Path without base, query and anchor.
 * @returns {boolean} True when a file answers it.
 */
function served(pathname) {
  const file = path.join(DIST, decodeURIComponent(pathname));
  if (pathname === "" || pathname.endsWith("/")) return existsSync(path.join(file, "index.html"));
  return existsSync(file) || existsSync(`${file}.html`) || existsSync(path.join(file, "index.html"));
}

/**
 * Reads every address a page uses in href, src and srcset.
 *
 * @param {string} html Content of the page.
 * @returns {{tag: string, element: string, attribute: string, value: string}[]} The addresses.
 */
function addresses(html) {
  const found = [];
  for (const match of html.matchAll(/<([a-z]+)\b[^>]*>/gi)) {
    const tag = match[1].toLowerCase();
    for (const attribute of match[0].matchAll(/\s(href|src|srcset)=(["'])(.*?)\2/gi)) {
      const values = attribute[1].toLowerCase() === "srcset" ? attribute[3].split(",").map((part) => part.trim().split(/\s+/)[0]) : [attribute[3]];
      for (const value of values) found.push({ tag, element: match[0], attribute: attribute[1].toLowerCase(), value: value.replace(/&amp;/g, "&") });
    }
  }
  return found;
}

const all = existsSync(DIST) ? await files(DIST) : [];
const pages = all.filter((file) => file.endsWith(".html"));

test("the build exists", () => {
  assert.ok(pages.length > 0, "dist/ is empty, run npm run build first");
});

test("the fixed addresses exist", () => {
  for (const route of REQUIRED) assert.ok(served(route), `missing page /${route}`);
  assert.ok(all.includes("404.html"), "missing 404.html");
  assert.ok(all.includes("sitemap-index.xml"), "missing sitemap");
  assert.ok(all.some((file) => file.startsWith("pagefind/")), "missing search index");
});

test("dates of the legal pages are written for their readers", async () => {
  const pagesWithDate = {
    "datenschutz/index.html": /Stand: (\d{2}\.\d{2}\.\d{4}|&lt;)/,
    "datenschutz/app/index.html": /Stand: (\d{2}\.\d{2}\.\d{4}|&lt;)/,
    "en/privacy/app/index.html": /Last updated: (\d{1,2} [A-Z][a-z]+ \d{4}|&lt;)/,
  };
  for (const [page, pattern] of Object.entries(pagesWithDate)) {
    const html = await readFile(path.join(DIST, page), "utf8");
    assert.match(html, pattern, page);
    assert.doesNotMatch(html, /(Stand|Last updated): \d{4}-\d{2}-\d{2}/, page);
  }
});

test("the release stage is shown on the start and self-hosting pages", async () => {
  const site = parse(await readFile(fileURLToPath(new URL("../../src/data/site.yaml", import.meta.url)), "utf8"));
  const label = site.stage?.label ?? "";
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const page of ["index.html", "selbst-hosten/index.html"]) {
    const html = await readFile(path.join(DIST, page), "utf8");
    if (label) assert.match(html, new RegExp(`class="[^"]*(hero__badge--stage|notice--stage)[^"]*"[^>]*>\\s*(<strong>)?${escaped}`), page);
    else assert.doesNotMatch(html, /hero__badge--stage|notice--stage/, page);
  }
});

test("internal links and images lead to files of the build", async () => {
  const broken = [];
  for (const page of pages) {
    const html = await readFile(path.join(DIST, page), "utf8");
    for (const { value } of addresses(html)) {
      if (!value.startsWith("/") || value.startsWith("//")) continue;
      const pathname = value.split(/[?#]/)[0];
      if (!pathname.startsWith(BASE)) {
        broken.push(`${page}: ${value} (without base ${BASE})`);
        continue;
      }
      if (!served(pathname.slice(BASE.length))) broken.push(`${page}: ${value}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("anchors of internal links exist on the target page", async () => {
  const ids = new Map();
  /**
   * Reads the ids of a page once.
   *
   * @param {string} pathname Path without base.
   * @returns {Promise<Set<string>>} Ids in the page.
   */
  const idsOf = async (pathname) => {
    if (!ids.has(pathname)) {
      const html = await readFile(path.join(DIST, decodeURIComponent(pathname), "index.html"), "utf8");
      ids.set(pathname, new Set([...html.matchAll(/\sid=(["'])(.*?)\1/g)].map((match) => match[2])));
    }
    return ids.get(pathname);
  };
  const broken = [];
  for (const page of pages) {
    const html = await readFile(path.join(DIST, page), "utf8");
    const own = `${path.dirname(page) === "." ? "" : `${path.dirname(page)}/`}`;
    for (const { tag, value } of addresses(html)) {
      if (tag !== "a" || !value.includes("#") || value.startsWith("//")) continue;
      const [target, anchor] = value.split("#");
      if (!anchor || anchor === "_top" || (target && !target.startsWith(BASE))) continue;
      const pathname = target ? target.slice(BASE.length) : own;
      if (page.endsWith("404.html") || !pathname.endsWith("/") || !served(pathname)) continue;
      if (!(await idsOf(pathname)).has(decodeURIComponent(anchor))) broken.push(`${page}: ${value}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("no page loads anything from another server", async () => {
  const loaded = [];
  for (const page of pages) {
    const html = await readFile(path.join(DIST, page), "utf8");
    for (const { tag, element, attribute, value } of addresses(html)) {
      if (!/^(https?:)?\/\//i.test(value)) continue;
      // Links to other servers are fine, everything the browser fetches by itself is not
      const link = tag === "a" || (tag === "link" && /\srel=["'](canonical|alternate|sitemap|me)["']/i.test(element));
      if (!link || attribute !== "href") loaded.push(`${page}: ${element}`);
    }
    for (const match of html.matchAll(/url\(\s*["']?(https?:)?\/\/[^)]+\)/gi)) loaded.push(`${page}: ${match[0]}`);
  }
  assert.deepEqual(loaded, []);
});

test("stylesheets load nothing from another server", async () => {
  for (const file of all.filter((name) => name.endsWith(".css"))) {
    const css = await readFile(path.join(DIST, file), "utf8");
    assert.doesNotMatch(css, /@import\s+(url\()?["']?(https?:)?\/\//i, file);
    assert.doesNotMatch(css, /url\(\s*["']?(https?:)?\/\//i, file);
  }
});
