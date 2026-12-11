/**
 * Release notes of GitHub releases for the news page (src/pages/neuigkeiten.astro).
 *
 * The notes come from the release workflows of the sources and use a small part of Markdown:
 * headings, list items with "*" or "-", block quotes, bold text, inline code and bare URLs. This
 * module turns exactly that into HTML, without a Markdown renderer. Everything else stays text,
 * and every piece of the notes is escaped first, so no HTML from a release reaches the page.
 */

/**
 * Escapes text for HTML content and attribute values.
 *
 * @param {string} text Raw text.
 * @returns {string} Text with &, <, >, " and ' escaped.
 */
export function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

/**
 * Renders bold text and bare URLs of a piece of text without code.
 *
 * @param {string} text Raw text outside code spans.
 * @returns {string} HTML.
 */
function formatText(text) {
  // URLs are found in the raw text, so quotes, angle brackets and "**" around them end the URL and no
  // escaped entity is cut in half; a control character marks their place while the rest is escaped
  const urls = [];
  const marked = text
    .replace(/[\u0001\u0002]/g, "")
    .replace(/https?:\/\/[^\s<>"'`*]*[^\s<>"'`*.,;:!?)]/g, (url) => `\u0001${urls.push(url) - 1}\u0002`);
  return escapeHtml(marked)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\u0001(\d+)\u0002/g, (_, index) => {
      const url = escapeHtml(urls[Number(index)]);
      return `<a href="${url}">${url}</a>`;
    });
}

/**
 * Renders one line of release notes: inline code, bold text and bare URLs.
 *
 * @param {string} line Raw line without list or quote marker.
 * @returns {string} HTML, safe to insert.
 */
export function inlineHtml(line) {
  return line
    .split(/(`[^`]+`)/)
    .map((part) => (/^`[^`]+`$/.test(part) ? `<code>${escapeHtml(part.slice(1, -1))}</code>` : formatText(part)))
    .join("");
}

/** Icons of the categories in the release notes, by heading text without icon (case-insensitive). */
const CATEGORY_ICONS = new Map([
  ["breaking changes", "🚨"],
  ["security", "🔒"],
  ["features", "🚀"],
  ["enhancements", "🌟"],
  ["bug fixes", "🐛"],
  ["documentation", "📚"],
  ["tests", "🧪"],
  ["other", "🔧"],
]);

/** Pictographs, variation selectors, joiners and spaces at the start of a heading. */
const LEADING_EMOJI = /^[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D\s]+/u;

/**
 * Finds the icon of a heading and removes any emoji the release notes already put in front of it,
 * so old notes (no emoji) and new ones (emoji written by the release workflow) look the same.
 *
 * @param {string} heading Heading text without "#".
 * @returns {{icon: string | undefined, text: string}} Icon of a known category, and the text
 *   without leading emoji; for an unknown heading no icon and the text unchanged.
 */
export function categoryIcon(heading) {
  const text = heading.replace(LEADING_EMOJI, "").trim();
  const icon = CATEGORY_ICONS.get(text.toLowerCase());
  return icon ? { icon, text } : { icon: undefined, text: heading };
}

/**
 * Splits release notes into headings, paragraphs, list items and block quotes.
 *
 * Headings lose their "#" and become "h" blocks, with the icon of their category if they name
 * one (see categoryIcon). Consecutive list items become one list, consecutive quoted lines one
 * quote. Empty lines only separate blocks.
 *
 * @param {string} body Release notes as written on GitHub.
 * @returns {{type: "h" | "p" | "ul" | "quote", items: string[], icon?: string}[]} Blocks whose
 *   items are HTML; only "h" blocks of a known category have an icon.
 */
export function releaseBlocks(body) {
  const result = [];
  for (const raw of String(body ?? "").split("\n")) {
    const trimmed = raw.trim();
    const line = trimmed.replace(/^#+\s*/, "");
    if (!line) continue;
    if (/^#+\s/.test(trimmed)) {
      const { icon, text } = categoryIcon(line);
      result.push({ type: "h", items: [inlineHtml(text)], ...(icon ? { icon } : {}) });
      continue;
    }
    const item = /^[*-]\s+(.*)$/.exec(line);
    const quote = /^>\s?(.*)$/.exec(line);
    const type = item ? "ul" : quote ? "quote" : "p";
    const html = inlineHtml(item ? item[1] : quote ? quote[1] : line);
    const last = result.at(-1);
    if (type !== "p" && last?.type === type) last.items.push(html);
    else result.push({ type, items: [html] });
  }
  return result;
}
