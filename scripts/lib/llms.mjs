/**
 * Markdown copies of the built pages for language models (llmstxt.org): every HTML page in dist/
 * gets a Markdown file next to it, /llms.txt lists them with title and description, and
 * /llms-full.txt holds all of them in one document.
 *
 * Everything is made from the finished HTML, not from the sources, so the project pages (Astro),
 * the guides and the reference copied by scripts/sync-sources.mjs come out the same way and a new
 * page needs no extra step. The Astro integration in src/integrations/llms.mjs calls this after the
 * build; the functions here only turn text into text and are tested in test/llms.test.mjs.
 */

import { select, selectAll } from "hast-util-select";
import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkGfm from "remark-gfm";
import remarkStringify from "remark-stringify";
import { unified } from "unified";

import { codeLines } from "./markdown.mjs";

/** Parts of a page that are no content: navigation, buttons, icons, the second screenshot. */
const NOISE = [
  "script",
  "style",
  "template",
  "svg",
  "button",
  "nav",
  "footer",
  "starlight-toc",
  "mobile-starlight-toc",
  // Icons are hidden from screen readers; the title of an aside is too, but it is text
  "[aria-hidden='true']:not(.starlight-aside__title)",
  ".sl-anchor-link",
  ".skip-link",
  ".pagination-links",
  ".shot__dark",
  ".sr-only",
];

/**
 * Address of the Markdown copy of a page: "/funktionen/" becomes "/funktionen.md", the start
 * page (the base path itself) "/index.md". The same rule names the files in dist/ and the links
 * rel="alternate" in the pages.
 *
 * @param {string} pathname Path of the page including the base path, ending with "/".
 * @param {string} base Base path of the site, e.g. "/" or "/tutti-website/".
 * @returns {string} Path of the Markdown file including the base path.
 */
export function markdownHref(pathname, base) {
  if (pathname === base || pathname === base.replace(/\/$/, "")) return `${base}index.md`;
  return `${pathname.replace(/\/+$/, "")}.md`;
}

/** Inline elements that buttons and badges put side by side without a space. */
const INLINE = new Set(["a", "span", "strong", "em", "code"]);

/**
 * Puts a space between inline elements that touch each other, so that two buttons in a row do not
 * become one word ("[Selbst hosten](…)[Dokumentation](…)"). Code stays as it is: Expressive Code
 * splits a line into one <span> per token, with the spaces already in the text.
 *
 * @param {import("hast").Element} tree Element to change.
 * @returns {void}
 */
function separateInline(tree) {
  const walk = (node) => {
    if (!node.children || node.tagName === "pre" || node.tagName === "code") return;
    const children = [];
    for (const child of node.children) {
      const before = children.at(-1);
      if (before?.type === "element" && child.type === "element" && INLINE.has(before.tagName) && INLINE.has(child.tagName)) {
        children.push({ type: "text", value: " " });
      }
      children.push(child);
    }
    node.children = children;
    node.children.forEach(walk);
  };
  walk(tree);
}

/**
 * Removes every node matching one of the selectors from a tree.
 *
 * @param {import("hast").Element} tree Element to clean.
 * @param {string[]} selectors CSS selectors of the nodes to drop.
 * @returns {void}
 */
function removeAll(tree, selectors) {
  const drop = new Set(selectAll(selectors.join(","), tree));
  const walk = (node) => {
    if (!node.children) return;
    node.children = node.children.filter((child) => !drop.has(child));
    node.children.forEach(walk);
  };
  walk(tree);
}

/**
 * Makes a link of the site absolute, so that a copy read on its own still leads somewhere.
 *
 * @param {string} value Address from href or src.
 * @param {string} origin Origin of the site without trailing slash.
 * @returns {string} The address, absolute when it started with "/".
 */
function absolute(value, origin) {
  return value.startsWith("/") && !value.startsWith("//") ? `${origin}${value}` : value;
}

/**
 * Turns one built page into Markdown: the main heading, the description as quote, then the content
 * of <main> without navigation and icons. A folding entry (<details>) keeps its question as bold
 * line. The title for lists is the <title> without the site name ("Support | Tutti" → "Support").
 *
 * @param {string} html Content of the HTML file.
 * @param {{origin: string}} options Origin of the site for absolute links.
 * @returns {{title: string, description: string, lang: string, markdown: string} | null} The page,
 *   null when it has no <main> or asks not to be indexed (redirects, error pages).
 */
export function pageToMarkdown(html, { origin }) {
  const tree = unified().use(rehypeParse).parse(html);
  if (select("meta[http-equiv='refresh'], meta[name='robots'][content*='noindex']", tree)) return null;
  const main = select("main", tree);
  if (!main) return null;
  const titleNode = select("title", tree);
  const fullTitle = titleNode ? textOf(titleNode) : "";
  const h1 = select("h1", main);
  const title = fullTitle.replace(/\s+\|\s+[^|]+$/, "").trim() || (h1 ? textOf(h1) : "");
  const heading = h1 ? textOf(h1) : title;
  const description = select("meta[name='description']", tree)?.properties.content ?? "";
  const lang = select("html", tree)?.properties.lang ?? "";

  // Starlight puts the heading and the text in separate panels; the text is .sl-markdown-content
  const content = select(".sl-markdown-content", main) ?? main;
  removeAll(content, NOISE);
  if (content === main && h1) removeAll(content, ["h1"]);
  for (const node of selectAll("a[href], img[src]", content)) {
    if (node.properties.href) node.properties.href = absolute(String(node.properties.href), origin);
    if (node.properties.src) node.properties.src = absolute(String(node.properties.src), origin);
  }
  // Expressive Code names the language on <pre>, Markdown wants it on the fence
  for (const pre of selectAll("pre[data-language]", content)) {
    const code = select("code", pre);
    const language = String(pre.properties.dataLanguage);
    if (code && language && language !== "plaintext") code.properties.className = [`language-${language}`];
  }
  separateInline(content);
  for (const summary of selectAll("summary", content)) {
    summary.tagName = "p";
    summary.children = [{ type: "element", tagName: "strong", properties: {}, children: summary.children }];
  }

  const processor = unified()
    .use(rehypeRemark)
    // Tables without padding: aligned columns would multiply the size of the API reference
    .use(remarkGfm, { tablePipeAlign: false })
    .use(remarkStringify, { bullet: "-", emphasis: "_", rule: "-", fences: true });
  const body = processor.stringify(processor.runSync({ type: "root", children: content.children }));
  const markdown = `# ${heading}\n\n${description ? `> ${description}\n\n` : ""}${body.trim()}\n`;
  return { title, description, lang, markdown };
}

/**
 * Plain text of a node, whitespace collapsed.
 *
 * @param {import("hast").Node} node Node of the tree.
 * @returns {string} The text.
 */
function textOf(node) {
  const parts = [];
  const walk = (child) => {
    if (child.type === "text") parts.push(child.value);
    else if (child.children) child.children.forEach(walk);
  };
  walk(node);
  return parts.join("").replace(/\s+/g, " ").trim();
}

/**
 * Reads the internal links of a part of a page in their order, e.g. the sidebar of the
 * documentation, to sort llms.txt like the site.
 *
 * @param {string} html Content of the HTML file.
 * @param {string} selector CSS selector of the part.
 * @param {string} base Base path of the site.
 * @returns {string[]} Routes without base, e.g. "docs/verein/".
 */
export function linkOrder(html, selector, base) {
  const part = select(selector, unified().use(rehypeParse).parse(html));
  if (!part) return [];
  return selectAll("a[href]", part)
    .map((link) => String(link.properties.href).split("#")[0])
    .filter((href) => href.startsWith(base))
    .map((href) => href.slice(base.length));
}

/**
 * Sorts the pages into the sections of llms.txt. Guides and reference come in the order of the
 * documentation's sidebar, project pages in the order of the site navigation and footer, legal
 * pages go to "Optional" (llmstxt.org: may be skipped when the context is short).
 *
 * @param {{route: string, lang: string}[]} pages Pages with their path without base.
 * @param {{order: string[], legal: string[]}} options Routes in reading order, routes of legal pages.
 * @returns {{title: string, pages: object[]}[]} Non-empty sections in fixed order.
 */
export function sections(pages, { order, legal }) {
  const rank = (page) => {
    const index = order.indexOf(page.route);
    return index === -1 ? order.length : index;
  };
  const sorted = [...pages].sort((a, b) => rank(a) - rank(b) || a.route.localeCompare(b.route));
  const groups = [
    { title: "Projekt", test: (page) => !page.route.startsWith("docs/") && !page.lang.startsWith("en") },
    { title: "Dokumentation", test: (page) => page.route.startsWith("docs/") && !page.route.startsWith("docs/referenz/") },
    { title: "Referenz", test: (page) => page.route.startsWith("docs/referenz/") },
    { title: "English", test: (page) => page.lang.startsWith("en") },
  ];
  const result = groups.map((group) => ({ title: group.title, pages: [] }));
  const optional = { title: "Optional", pages: [] };
  for (const page of sorted) {
    if (legal.includes(page.route)) {
      optional.pages.push(page);
      continue;
    }
    const index = groups.findIndex((group) => group.test(page));
    result[index].pages.push(page);
  }
  return [...result, optional].filter((section) => section.pages.length > 0);
}

/**
 * Writes /llms.txt: name, summary, a note on the Markdown copies and one link per page.
 *
 * @param {{name: string, summary: string, details: string}} site Texts of the head.
 * @param {{title: string, pages: {title: string, description: string, url: string}[]}[]} groups Sections.
 * @returns {string} Content of llms.txt.
 */
export function llmsIndex(site, groups) {
  const lines = [`# ${site.name}`, "", `> ${site.summary}`, "", site.details, ""];
  for (const group of groups) {
    lines.push(`## ${group.title}`, "");
    for (const page of group.pages) lines.push(`- [${page.title}](${page.url})${page.description ? `: ${page.description}` : ""}`);
    lines.push("");
  }
  return `${lines.join("\n").trim()}\n`;
}

/**
 * Writes /llms-full.txt: the head of llms.txt, then every page in the same order, each with the
 * address it comes from.
 *
 * @param {{name: string, summary: string, details: string}} site Texts of the head.
 * @param {{title: string, pages: {url: string, page: string, markdown: string}[]}[]} groups Sections.
 * @returns {string} Content of llms-full.txt.
 */
export function llmsFull(site, groups) {
  const parts = [`# ${site.name}\n\n> ${site.summary}\n\n${site.details}\n`];
  for (const group of groups) {
    for (const page of group.pages) {
      // Every page starts with "# ": one level down, so that the document keeps one title
      const lines = page.markdown.split("\n");
      const code = codeLines(lines);
      const shifted = lines.map((line, index) => (code[index] ? line : line.replace(/^(#{1,5}) /, "#$1 "))).join("\n");
      parts.push(`${shifted.trim()}\n\nQuelle: ${page.page}\n`);
    }
  }
  return parts.join("\n---\n\n");
}
