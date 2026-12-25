/**
 * Tests the built site in dist/ (run after "npm run build"): the pages that app stores and the
 * law need exist at their fixed addresses, every internal link and image leads to a file of the
 * build, no page loads anything from another server, and the site is readable for search engines
 * and language models (descriptions, headings, robots.txt, llms.txt, Markdown copies, JSON-LD,
 * contact address in the footer, explanatory text and FAQ on the start pages).
 * BASE_PATH must be the same as for the build; scripts/verify.sh builds below a base path so that
 * a link without it shows up here.
 */

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

import { PAGE_PAIRS } from "../../scripts/lib/i18n.mjs";
import { markdownHref } from "../../scripts/lib/llms.mjs";
import { basePath, siteUrl } from "../../scripts/lib/site.mjs";

const DIST = fileURLToPath(new URL("../../dist/", import.meta.url));
const BASE = basePath();

// Addresses that stand in store entries and on printed material, they never change
const REQUIRED = [
  "",
  "docs/",
  "en/docs/",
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
  "en/",
  "en/features/",
  "en/app/",
  "en/self-hosting/",
  "en/news/",
  "en/legal-notice/",
  "en/privacy/",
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

test("the address of the responsible person keeps a space between postcode and city", async () => {
  const legal = parse(await readFile(fileURLToPath(new URL("../../src/data/legal.yaml", import.meta.url)), "utf8"));
  const html = await readFile(path.join(DIST, "impressum/index.html"), "utf8");
  // Astro joins two expressions on separate lines without a space (#25)
  assert.ok(html.includes(`${legal.owner.postcode} ${legal.owner.city}`), "postcode and city run together");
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

/**
 * Route of a built page without base: "app/index.html" → "app/".
 *
 * @param {string} page Path of the HTML file in dist/.
 * @returns {string} Route of the page.
 */
function routeOf(page) {
  const dir = path.dirname(page);
  return dir === "." ? "" : `${dir}/`;
}

// Pages with content, by the same rule as pageToMarkdown(): no redirects, nothing marked noindex
const contentPages = [];
for (const page of pages.filter((name) => name.endsWith("index.html"))) {
  const html = await readFile(path.join(DIST, page), "utf8");
  if (!/<meta\s+http-equiv=["']refresh["']|<meta\s+name=["']robots["'][^>]*noindex/i.test(html)) contentPages.push(page);
}

test("every page has a title, a description, one main heading and alt texts", async () => {
  const problems = [];
  for (const page of contentPages) {
    const html = await readFile(path.join(DIST, page), "utf8");
    if (!/<html[^>]*\slang="[a-z]{2}"/.test(html)) problems.push(`${page}: no lang`);
    if (!/<title>[^<]+<\/title>/.test(html)) problems.push(`${page}: no title`);
    if (!/<meta name="description" content="[^"]{20,}"/.test(html)) problems.push(`${page}: no description`);
    const h1 = html.match(/<h1[\s>]/g)?.length ?? 0;
    if (h1 !== 1) problems.push(`${page}: ${h1} h1`);
    for (const img of html.match(/<img\b[^>]*>/g) ?? []) if (!/\salt=/.test(img)) problems.push(`${page}: ${img}`);
    // Astro drops a line break between a word and a link, the words then run together
    for (const match of html.matchAll(/[\p{L}]<a\s|<\/a>[\p{L}(]/gu)) problems.push(`${page}: ${html.slice(match.index - 30, match.index + 30)}`);
  }
  assert.deepEqual(problems, []);
});

test("robots.txt allows every crawler and names the sitemap", async () => {
  const robots = await readFile(path.join(DIST, "robots.txt"), "utf8");
  assert.match(robots, /^User-agent: \*\nAllow: \/$/m);
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/m);
  assert.ok(robots.includes(`Sitemap: ${siteUrl()}${BASE}sitemap-index.xml`));
  assert.ok(all.includes("sitemap-index.xml"));
});

test("every page links its Markdown copy, and the copy exists", async () => {
  const problems = [];
  for (const page of contentPages) {
    const html = await readFile(path.join(DIST, page), "utf8");
    const expected = markdownHref(`${BASE}${routeOf(page)}`, BASE);
    if (!html.includes(`<link rel="alternate" type="text/markdown" href="${expected}"`)) problems.push(`${page}: no link to ${expected}`);
    const file = path.join(DIST, expected.slice(BASE.length));
    if (!existsSync(file)) problems.push(`${page}: ${expected} missing`);
    else if (!(await readFile(file, "utf8")).startsWith("# ")) problems.push(`${expected}: no heading`);
  }
  assert.deepEqual(problems, []);
  assert.ok(!(await readFile(path.join(DIST, "404.html"), "utf8")).includes('type="text/markdown"'), "the error page has no copy");
});

test("llms.txt links every Markdown copy, llms-full.txt holds them all", async () => {
  const index = await readFile(path.join(DIST, "llms.txt"), "utf8");
  const full = await readFile(path.join(DIST, "llms-full.txt"), "utf8");
  assert.match(index, /^# .+\n\n> .+/);
  const links = [...index.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm)].map((match) => match[1]);
  assert.equal(links.length, contentPages.length);
  for (const link of links) {
    assert.ok(link.startsWith(`${siteUrl()}${BASE}`), link);
    assert.ok(existsSync(path.join(DIST, link.slice(`${siteUrl()}${BASE}`.length))), link);
  }
  for (const page of ["", "support/", "docs/"]) assert.ok(full.includes(`Quelle: ${siteUrl()}${BASE}${page}\n`), page);
});

test("structured data describes the project and the questions", async () => {
  /**
   * Reads the JSON-LD objects of a page.
   *
   * @param {string} page Path of the HTML file in dist/.
   * @returns {Promise<object[]>} The objects.
   */
  const jsonLd = async (page) => {
    const html = await readFile(path.join(DIST, page), "utf8");
    return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap((match) => JSON.parse(match[1]));
  };
  const start = await jsonLd("index.html");
  assert.deepEqual(start.map((entry) => entry["@type"]).sort(), ["Organization", "SoftwareApplication"]);
  const app = start.find((entry) => entry["@type"] === "SoftwareApplication");
  assert.equal(app.author["@id"], start.find((entry) => entry["@type"] === "Organization")["@id"]);
  assert.equal(app.offers.price, "0");
  const org = start.find((entry) => entry["@type"] === "Organization");
  assert.equal(org.contactPoint.email, org.email);
  assert.equal(org.contactPoint.contactType, "customer support");
  assert.deepEqual(org.contactPoint.availableLanguage, ["German", "English"]);
  const faq = parse(await readFile(fileURLToPath(new URL("../../src/data/faq.yaml", import.meta.url)), "utf8"));
  for (const [page, lang] of [["support/index.html", "de"], ["en/support/index.html", "en"]]) {
    const [entry] = await jsonLd(page);
    assert.equal(entry["@type"], "FAQPage", page);
    const questions = faq.filter((item) => (item.lang ?? "de") === lang).map((item) => item.question);
    assert.deepEqual(entry.mainEntity.map((item) => item.name), questions, page);
  }
});

test("pages with a counterpart link both versions with hreflang, and the targets exist", async () => {
  const problems = [];
  const withLinks = new Set();
  for (const [german, english] of PAGE_PAIRS) {
    const built = [german, english].filter((route) => served(route.slice(1)));
    // The English project pages follow one after the other; a pair is checked once both exist
    if (built.length < 2) continue;
    for (const route of built) {
      const html = await readFile(path.join(DIST, route.slice(1), "index.html"), "utf8");
      const links = Object.fromEntries(
        [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((match) => [match[1], match[2]]),
      );
      withLinks.add(route);
      for (const [lang, target] of [["de", german], ["en", english], ["x-default", german]]) {
        const expected = `${siteUrl()}${BASE}${target.slice(1)}`;
        if (links[lang] !== expected) problems.push(`${route}: hreflang ${lang} is ${links[lang]}, expected ${expected}`);
      }
      if (!html.includes(`hreflang="${route === german ? "en" : "de"}"`) || !/class="lang-switch"/.test(html)) problems.push(`${route}: no language switch`);
    }
  }
  // Every page that names alternates points only to pages of the build
  for (const page of pages) {
    const html = await readFile(path.join(DIST, page), "utf8");
    for (const match of html.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)) {
      const target = new URL(match[1]).pathname;
      if (!target.startsWith(BASE) || !served(target.slice(BASE.length))) problems.push(`${page}: hreflang target ${match[1]} is not in the build`);
    }
  }
  assert.deepEqual(problems, []);
});

test("English pages carry their language and the English navigation", async () => {
  const problems = [];
  for (const page of contentPages.filter((name) => name.startsWith("en/") && !name.startsWith("en/docs/"))) {
    const html = await readFile(path.join(DIST, page), "utf8");
    if (!/<html[^>]*\slang="en"/.test(html)) problems.push(`${page}: lang is not en`);
    if (!html.includes('aria-label="Main navigation"')) problems.push(`${page}: no English navigation`);
  }
  assert.deepEqual(problems, []);
});

test("the footer of a page links only pages of its own language", async () => {
  // The language switcher leads to the other language, the footer no longer does (#31)
  const footerOf = async (page) =>
    (await readFile(path.join(DIST, page), "utf8")).match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0];
  assert.doesNotMatch(await footerOf("index.html"), /href="[^"]*\/en\//, "German footer links an English page");
  assert.match(await footerOf("en/index.html"), /href="[^"]*\/en\/privacy\/app\/"/, "English footer lost the app privacy page");
});

test("footer shows the contact address as a mailto link and the start pages explain Tutti", async () => {
  const site = parse(await readFile(fileURLToPath(new URL("../../src/data/site.yaml", import.meta.url)), "utf8"));
  const faq = parse(await readFile(fileURLToPath(new URL("../../src/data/faq.yaml", import.meta.url)), "utf8"));
  const mail = `href="mailto:${site.contact.support}"`;
  for (const [page, lang, heading, faqHeading] of [
    ["index.html", "de", "Was ist Tutti?", "Häufige Fragen"],
    ["en/index.html", "en", "What is Tutti?", "Frequently asked questions"],
  ]) {
    const html = await readFile(path.join(DIST, page), "utf8");
    const footer = html.slice(html.indexOf('<footer class="site-footer"'));
    assert.ok(footer.includes(mail), `${page}: footer without mailto link`);
    assert.ok(html.includes(`>${heading}</h2>`), `${page}: heading "${heading}"`);
    assert.ok(html.includes(`>${faqHeading}</h2>`), `${page}: heading "${faqHeading}"`);
    const [first] = faq.filter((item) => (item.lang ?? "de") === lang);
    assert.ok(html.includes(first.question), `${page}: FAQ question`);
  }
  const support = await readFile(path.join(DIST, "support/index.html"), "utf8");
  assert.ok(support.includes(mail), "support page: footer mailto link");
});

/**
 * Reads a page of the build for the module tests.
 *
 * @param {string} page Page below dist/, e.g. "funktionen/index.html".
 * @returns {Promise<string>} The HTML.
 */
const built = (page) => readFile(path.join(DIST, page), "utf8");

/**
 * Cuts the part of a page between the opening tag of a section and its end.
 *
 * @param {string} html Page.
 * @param {string} id Id of the section.
 * @returns {string | null} The section's HTML, null when it does not exist.
 */
function section(html, id) {
  const match = new RegExp(`<section[^>]*\\sid="${id}"[^>]*>`).exec(html);
  if (!match) return null;
  return html.slice(match.index, html.indexOf("</section>", match.index));
}

test("start pages show all six modules, planned ones with a badge, available ones linking to the features", async () => {
  const modules = parse(await readFile(fileURLToPath(new URL("../../src/data/modules.yaml", import.meta.url)), "utf8"));
  assert.equal(modules.length, 6);
  for (const [page, lang, features, badge] of [
    ["index.html", "de", "funktionen/", "In Planung"],
    ["en/index.html", "en", "en/features/", "Planned"],
  ]) {
    const html = await built(page);
    for (const module of modules) {
      const title = lang === "en" ? module.en.title : module.title;
      assert.ok(html.includes(`>${title}</h3>`) || html.includes(`${title} <span class="badge">`), `${page}: module "${title}"`);
      if (module.status === "available") {
        assert.ok(html.includes(`href="${BASE}${features}#${module.id}"`), `${page}: link to #${module.id}`);
      }
    }
    assert.equal((html.match(new RegExp(`<span class="badge">${badge}</span>`, "g")) ?? []).length, modules.filter((m) => m.status === "planned").length, `${page}: badges`);
    // The apps are not released: their section on the start page shows no screenshots
    const appsStart = html.indexOf('<div class="apps">');
    assert.notEqual(appsStart, -1, `${page}: apps section`);
    const apps = html.slice(appsStart);
    assert.ok(!apps.slice(0, apps.indexOf("</section>")).includes("<img"), `${page}: screenshot in the apps section`);
  }
});

test("the features pages have a section per available module, the general functions and the planned modules", async () => {
  const modules = parse(await readFile(fileURLToPath(new URL("../../src/data/modules.yaml", import.meta.url)), "utf8"));
  for (const [page, planned, general] of [
    ["funktionen/index.html", "geplant", "Für alle Module"],
    ["en/features/index.html", "planned", "Across all modules"],
  ]) {
    const html = await built(page);
    for (const module of modules.filter((entry) => entry.status === "available")) {
      assert.ok(section(html, module.id), `${page}: section #${module.id}`);
    }
    assert.ok(section(html, "allgemein")?.includes(`>${general}</h2>`), `${page}: general section`);
    // The section appears only while there are planned modules
    const anyPlanned = modules.some((entry) => entry.status === "planned");
    assert.equal(section(html, planned) !== null, anyPlanned, `${page}: planned section`);
    // The guides link of every available module leads to its documentation area
    const prefix = page.startsWith("en/") ? "en/" : "";
    for (const module of modules.filter((entry) => entry.status === "available")) {
      assert.ok(section(html, module.id)?.includes(`href="${BASE}${prefix}docs/${module.id}/"`), `${page}: guides link of #${module.id}`);
    }
    for (const module of modules.filter((entry) => entry.status === "planned")) {
      assert.ok(section(html, planned)?.includes(`id="${module.id}"`), `${page}: planned module ${module.id}`);
    }
  }
});
