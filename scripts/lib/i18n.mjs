/**
 * Languages of the website: German lives at the root, English below /en/. This file is the one
 * place that knows which German page belongs to which English page (the project pages; the
 * documentation uses the same path below /docs/ and /en/docs/). The layout uses it for the
 * hreflang links and the language switch, the tests check the pairs against the build.
 *
 * Paths are written without base path, with a leading and a trailing slash ("/funktionen/").
 */

/** German and English address of every project page that exists in both languages. */
export const PAGE_PAIRS = [
  ["/", "/en/"],
  ["/funktionen/", "/en/features/"],
  ["/app/", "/en/app/"],
  ["/selbst-hosten/", "/en/self-hosting/"],
  ["/neuigkeiten/", "/en/news/"],
  ["/support/", "/en/support/"],
  ["/impressum/", "/en/legal-notice/"],
  ["/datenschutz/", "/en/privacy/"],
  ["/datenschutz/app/", "/en/privacy/app/"],
];

/**
 * Brings a path to the form used in PAGE_PAIRS: leading and trailing slash, no query, no anchor.
 *
 * @param {string} path Path without base, e.g. "docs" or "/docs/verein".
 * @returns {string} Normalized path.
 */
export function normalize(path) {
  const clean = path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
  return clean ? `/${clean}/` : "/";
}

/**
 * Tells in which language a page is written, judged by its address.
 *
 * @param {string} path Path without base.
 * @returns {"de" | "en"} "en" below /en/, otherwise "de".
 */
export function langOf(path) {
  const normalized = normalize(path);
  return normalized === "/en/" || normalized.startsWith("/en/") ? "en" : "de";
}

/**
 * Finds the address of a page in the other (or the same) language.
 *
 * @param {string} path Path without base of a page in any language.
 * @param {"de" | "en"} lang Language of the wanted address.
 * @returns {string | null} The address, or null when the page has no counterpart (404, feeds).
 */
export function alternate(path, lang) {
  const normalized = normalize(path);
  const own = langOf(normalized);
  if (own === lang) return PAGE_PAIRS.some((pair) => pair.includes(normalized)) || /^(\/en)?\/docs\//.test(normalized) ? normalized : null;
  // Documentation: same path below /docs/ and /en/docs/
  if (own === "de" && normalized.startsWith("/docs/")) return `/en${normalized}`;
  if (own === "en" && normalized.startsWith("/en/docs/")) return normalized.slice("/en".length);
  const pair = PAGE_PAIRS.find((entry) => entry[own === "de" ? 0 : 1] === normalized);
  return pair ? pair[lang === "de" ? 0 : 1] : null;
}

/**
 * Picks the English texts of a data entry. Fields of `en` replace the German ones, everything
 * else (and every field `en` leaves out) stays German. A link to the German documentation
 * ("docs") follows to the English documentation unless `en` names another one.
 *
 * @template {{en?: object, docs?: string}} T
 * @param {T} entry Entry of features.yaml, apps.yaml or screenshots.yaml.
 * @param {"de" | "en"} lang Language of the page.
 * @returns {Omit<T, "en">} The entry without its `en` block.
 */
export function localized(entry, lang) {
  const { en, ...rest } = entry;
  if (lang !== "en") return rest;
  const texts = Object.fromEntries(Object.entries(en ?? {}).filter(([, value]) => value !== undefined));
  const result = { ...rest, ...texts };
  if (!texts.docs && typeof rest.docs === "string" && rest.docs.startsWith("/docs")) result.docs = alternate(rest.docs, "en");
  return result;
}
