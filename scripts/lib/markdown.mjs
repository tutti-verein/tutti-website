/**
 * Markdown helpers for scripts/sync-sources.mjs: cut sections out of a file, find its title and
 * headings, and rewrite links and images so that a text written for GitHub works on the website.
 *
 * Everything here works line by line on plain text and knows fenced code blocks, which are never
 * changed. There is no Markdown parser on purpose: the sources are READMEs and docs written by
 * hand, and the rules below are few and testable (test/markdown.test.mjs).
 */

import GithubSlugger from "github-slugger";

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;

/**
 * Marks for every line whether it belongs to a fenced code block (the fence lines included).
 *
 * @param {string[]} lines Lines of the file.
 * @returns {boolean[]} True for lines inside a code block.
 */
export function codeLines(lines) {
  const inside = [];
  let fence = null;
  for (const line of lines) {
    const match = FENCE.exec(line);
    if (fence === null && match) {
      fence = match[1][0].repeat(match[1].length);
      inside.push(true);
    } else if (fence !== null) {
      inside.push(true);
      if (match && match[1].startsWith(fence)) fence = null;
    } else {
      inside.push(false);
    }
  }
  return inside;
}

/**
 * Turns the text of a heading into plain text for titles and anchors (no links, code marks or emphasis).
 *
 * @param {string} text Heading as written.
 * @returns {string} Plain text.
 */
export function plainHeading(text) {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]/g, "")
    .trim();
}

/**
 * Lists the headings of a file outside code blocks, with the anchor GitHub gives them.
 *
 * @param {string} markdown Content of the file.
 * @returns {{line: number, level: number, text: string, slug: string}[]} Headings in order.
 */
export function headings(markdown) {
  const lines = markdown.split("\n");
  const code = codeLines(lines);
  const slugger = new GithubSlugger();
  const found = [];
  lines.forEach((line, index) => {
    const match = !code[index] && HEADING.exec(line);
    if (match) {
      const text = plainHeading(match[2]);
      found.push({ line: index, level: match[1].length, text, slug: slugger.slug(text) });
    }
  });
  return found;
}

/**
 * Splits off the first level-one heading as the title of a whole file.
 *
 * @param {string} markdown Content of the file.
 * @returns {{title: string | null, body: string}} The title and the rest without it.
 */
export function takeTitle(markdown) {
  const first = headings(markdown).find((heading) => heading.level === 1);
  if (!first) return { title: null, body: markdown };
  const lines = markdown.split("\n");
  lines.splice(first.line, 1);
  return { title: first.text, body: lines.join("\n").replace(/^\s*\n/, "") };
}

/**
 * Cuts the named level-two sections out of a file. Each section runs to the next heading of level
 * one or two. Its own heading is dropped when it is the only section (the page title replaces it),
 * otherwise it stays. Deeper headings move up one level, so that they sit below the page title.
 *
 * @param {string} markdown Content of the file.
 * @param {string[]} names Texts of the "## " headings, in the order they should appear.
 * @returns {{text: string, slugs: string[]}} The sections and the anchors of all headings in them.
 * @throws {Error} When a name has no matching heading.
 */
export function cutSections(markdown, names) {
  const lines = markdown.split("\n");
  const all = headings(markdown);
  const parts = [];
  const slugs = [];
  for (const name of names) {
    const start = all.findIndex((heading) => heading.level === 2 && heading.text === name);
    if (start < 0) throw new Error(`section "## ${name}" not found`);
    const next = all.slice(start + 1).find((heading) => heading.level <= 2);
    const end = next ? next.line : lines.length;
    const keepOwnHeading = names.length > 1;
    const code = codeLines(lines);
    const body = [];
    for (let index = all[start].line; index < end; index += 1) {
      if (index === all[start].line && !keepOwnHeading) continue;
      const match = !code[index] && HEADING.exec(lines[index]);
      if (match && index !== all[start].line) {
        body.push(`${"#".repeat(Math.max(2, match[1].length - 1))} ${match[2]}`);
      } else {
        body.push(lines[index]);
      }
    }
    parts.push(body.join("\n").trim());
    for (const heading of all) {
      if (heading.line >= all[start].line && heading.line < end) slugs.push(heading.slug);
    }
  }
  return { text: parts.join("\n\n"), slugs };
}

/**
 * Splits a link target into path and anchor.
 *
 * @param {string} target Target as written, e.g. "docs/api/README.md#fehler".
 * @returns {{path: string, anchor: string}} Path without and anchor without "#".
 */
export function splitTarget(target) {
  const hash = target.indexOf("#");
  return hash < 0
    ? { path: target, anchor: "" }
    : { path: target.slice(0, hash), anchor: target.slice(hash + 1) };
}

/**
 * Tells whether a link target leaves the repository (scheme, protocol-relative or mail link).
 *
 * @param {string} target Target as written.
 * @returns {boolean} True for targets that stay as they are.
 */
export function isExternal(target) {
  return /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("//");
}

/**
 * Resolves a relative path against the folder of the file it appears in, as GitHub does.
 * A path starting with "/" is relative to the repository root.
 *
 * @param {string} fromFile Path of the file in the repository.
 * @param {string} target Relative path.
 * @returns {string} Path from the repository root, without "./" and "..".
 */
export function resolvePath(fromFile, target) {
  const parts = target.startsWith("/") ? [] : fromFile.split("/").slice(0, -1);
  for (const part of target.replace(/^\//, "").split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

/**
 * Rewrites every link and image target outside code: Markdown links, images, reference
 * definitions and the src, href and srcset attributes of inline HTML. Inline code stays untouched.
 *
 * @param {string} markdown Text to rewrite.
 * @param {(target: string, kind: "link" | "image") => string} rewrite Gives the new target.
 * @returns {string} The rewritten text.
 */
export function rewriteTargets(markdown, rewrite) {
  const lines = markdown.split("\n");
  const code = codeLines(lines);
  return lines
    .map((line, index) => {
      if (code[index]) return line;
      // Inline code spans are cut out first and put back afterwards
      const spans = [];
      let text = line.replace(/(`+)[^`]*?\1/g, (span) => {
        spans.push(span);
        return `\u0000${spans.length - 1}\u0000`;
      });
      // Images go first and are cut out as well, so that a linked image ("[![a](b.png)](c.md)")
      // leaves a plain label for the link around it
      const images = [];
      text = text.replace(
        /!\[((?:[^\]\\]|\\.)*)\]\(\s*<?([^)\s>]+)>?(\s+"[^"]*")?\s*\)/g,
        (match, label, target, title = "") => {
          images.push(`![${label}](${rewrite(target, "image")}${title})`);
          return `\u0001${images.length - 1}\u0001`;
        },
      );
      text = text.replace(
        /\[((?:[^\]\\]|\\.)*)\]\(\s*<?([^)\s>]+)>?(\s+"[^"]*")?\s*\)/g,
        (match, label, target, title = "") => `[${label}](${rewrite(target, "link")}${title})`,
      );
      text = text.replace(
        /^(\s{0,3}\[[^\]]+\]:\s*)(\S+)/,
        (match, start, target) => `${start}${rewrite(target, "link")}`,
      );
      // Every src, href and srcset of a tag, not only the first one
      text = text.replace(/<(img|a|source)\b[^>]*>/gi, (element, tag) => {
        const kind = tag.toLowerCase() === "a" ? "link" : "image";
        return element.replace(/(\s(src|href|srcset)=)(["'])(.*?)\3/gi, (match, start, attribute, quote, target) => {
          // srcset lists several candidates ("a.png 1x, b.png 2x"), each with its own address
          const value =
            attribute.toLowerCase() === "srcset"
              ? target.replace(/(^|,)(\s*)([^\s,]+)/g, (part, comma, space, url) => `${comma}${space}${rewrite(url, kind)}`)
              : rewrite(target, kind);
          return `${start}${quote}${value}${quote}`;
        });
      });
      text = text.replace(/\u0001(\d+)\u0001/g, (match, number) => images[Number(number)]);
      return text.replace(/\u0000(\d+)\u0000/g, (match, number) => spans[Number(number)]);
    })
    .join("\n");
}

/**
 * Takes the first paragraph of a text as a short description for search engines and llms.txt:
 * headings, code blocks, admonitions, tables, lists, images and HTML are skipped, links keep
 * their text, emphasis and inline code lose their marks. Longer text is cut at a word boundary.
 *
 * @param {string} markdown Text of a page without front matter.
 * @param {number} [max=160] Longest description in characters, an ellipsis included.
 * @returns {string} The description, empty when the text has no paragraph.
 */
export function summary(markdown, max = 160) {
  const lines = markdown.split("\n");
  const code = codeLines(lines);
  const paragraph = [];
  let admonition = false;
  for (const [index, line] of lines.entries()) {
    const text = line.trim();
    if (code[index]) {
      if (paragraph.length) break;
      continue;
    }
    if (/^:::/.test(text)) {
      admonition = !admonition && !/^:::\s*$/.test(text);
      if (paragraph.length) break;
      continue;
    }
    if (admonition) continue;
    if (!text) {
      if (paragraph.length) break;
      continue;
    }
    // Only plain prose makes a description; other blocks end a paragraph that has started
    if (/^(#{1,6}\s|[|>]|[-*+]\s|\d+[.)]\s|!\[|<)/.test(text)) {
      if (paragraph.length) break;
      continue;
    }
    // A paragraph that is only bold text is a heading in disguise ("**Noten und Setlists**")
    if (!paragraph.length && /^(\*\*|__)[^*_]+\1:?$/.test(text)) continue;
    paragraph.push(text);
  }
  // Inline code is kept as it is (names like METRICS_ENABLED), emphasis only around whole words
  const spans = [];
  const plain = paragraph
    .join(" ")
    .replace(/`([^`]+)`/g, (match, inner) => `\u0000${spans.push(inner) - 1}\u0000`)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(^|[^\p{L}\p{N}])(\*\*|__|\*|_)(\S(?:.*?\S)?)\2(?![\p{L}\p{N}])/gu, "$1$3")
    .replace(/\u0000(\d+)\u0000/g, (match, index) => spans[Number(index)])
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : cut.length).replace(/[\s,;:.–-]+$/, "")}…`;
}
