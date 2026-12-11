#!/usr/bin/env node
/**
 * Copies the texts and files listed in sources.yaml from their repositories into the website.
 *
 * Runs before every build (npm run build). It writes
 *   src/content/docs/docs/referenz/<key>/<page>/index.md   one Starlight page per entry
 *   src/content/docs/en/docs/referenz/<key>/<page>/index.md  its English version (see below)
 *   public/generated/<key>/<path>                          images of those pages and listed files
 *   src/data/generated/sources.json, releases.json         state of each source, release notes
 * and deletes what an earlier run left there. Links between copied texts lead to their pages on
 * the website, links to anything else to the file on GitHub at the same version.
 *
 * English: a source with "english: true" brings an English file per page (default docs/X becomes
 * docs/en/X, "en_from" names another file). Its links lead to the English pages. A page whose
 * English file does not exist yet gets an English placeholder ("Not translated yet", link to the
 * German page) and a warning; that is not a missing source and does not fail --strict. The same
 * holds for an English file that exists but does not fit (sections_en not found, image missing):
 * only that English page becomes a placeholder, the German pages stay as they are.
 *
 * A source that cannot be reached (repository still private, no network) gets placeholder pages,
 * so that the sidebar and every address stay the same. --strict turns that into an error.
 *
 * Usage: node scripts/sync-sources.mjs [--offline] [--strict] [--local <key>=<dir>]...
 *   --offline           read nothing from GitHub, every source without --local is a placeholder
 *   --strict            exit with 1 when a source is missing
 *   --local key=dir     read this source from a local checkout instead of GitHub
 * SYNC_OFFLINE=1 and SYNC_LOCAL="key=dir key2=dir2" do the same as the options.
 */

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

import {
  cutSections,
  headings,
  isExternal,
  resolvePath,
  rewriteTargets,
  splitTarget,
  summary,
  takeTitle,
} from "./lib/markdown.mjs";
import { withBase } from "./lib/site.mjs";
import { githubSource, localSource } from "./lib/source.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DOCS_DIR = "src/content/docs/docs/referenz";
export const EN_DOCS_DIR = "src/content/docs/en/docs/referenz";
export const FILES_DIR = "public/generated";
export const DATA_DIR = "src/data/generated";

/**
 * Reads the command line and the matching environment variables.
 *
 * @param {string[]} argv Arguments after the script name.
 * @param {NodeJS.ProcessEnv} env Environment.
 * @returns {{offline: boolean, strict: boolean, local: Map<string, string>, root: string}} Options.
 * @throws {Error} On unknown options.
 */
export function parseOptions(argv, env = process.env) {
  const options = { offline: env.SYNC_OFFLINE === "1", strict: false, local: new Map(), root: ROOT };
  const addLocal = (value) => {
    const [key, ...rest] = value.split("=");
    if (!key || rest.length === 0) throw new Error(`--local expects <key>=<dir>, got "${value}"`);
    options.local.set(key, path.resolve(rest.join("=")));
  };
  for (const value of (env.SYNC_LOCAL || "").split(/\s+/).filter(Boolean)) addLocal(value);
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--offline") options.offline = true;
    else if (argument === "--strict") options.strict = true;
    else if (argument === "--local") addLocal(argv[++index] ?? "");
    else if (argument.startsWith("--local=")) addLocal(argument.slice("--local=".length));
    else if (argument === "--root") options.root = path.resolve(argv[++index] ?? "");
    else throw new Error(`unknown option ${argument}`);
  }
  return options;
}

/**
 * Reads and checks sources.yaml.
 *
 * @param {string} root Root of the website repository.
 * @returns {Promise<object[]>} The sources.
 * @throws {Error} When an entry lacks a field, a key or address appears twice or "area" is no module id.
 */
export async function loadSources(root) {
  const config = parse(await readFile(path.join(root, "sources.yaml"), "utf8"));
  const sources = config?.sources ?? [];
  const keys = new Set();
  for (const source of sources) {
    for (const field of ["key", "label", "repo", "ref"]) {
      if (!source[field]) throw new Error(`sources.yaml: a source lacks "${field}"`);
    }
    if (!/^[a-z0-9-]+$/.test(source.key)) throw new Error(`sources.yaml: key "${source.key}" is not a slug`);
    if (keys.has(source.key)) throw new Error(`sources.yaml: key "${source.key}" twice`);
    keys.add(source.key);
    if (source.label_en !== undefined && typeof source.label_en !== "string") throw new Error(`sources.yaml: "label_en" of "${source.key}" is no text`);
    const targets = new Set();
    for (const page of source.pages ?? []) {
      for (const field of ["to", "title", "from"]) {
        if (!page[field]) throw new Error(`sources.yaml: a page of "${source.key}" lacks "${field}"`);
      }
      if (page.area !== undefined && !(typeof page.area === "string" && /^[a-z0-9-]+$/.test(page.area))) {
        throw new Error(`sources.yaml: "area" of "${source.key}/${page.to}" is no module id`);
      }
      if (page.area !== undefined && page.group) throw new Error(`sources.yaml: "${source.key}/${page.to}" has "area" and "group"`);
      for (const field of ["title_en", "en_from", "group_en"]) {
        if (page[field] !== undefined && typeof page[field] !== "string") throw new Error(`sources.yaml: "${field}" of "${source.key}/${page.to}" is no text`);
      }
      const sectionsEn = page.sections_en;
      if (sectionsEn !== undefined && !(Array.isArray(sectionsEn) && sectionsEn.every((section) => typeof section === "string"))) {
        throw new Error(`sources.yaml: "sections_en" of "${source.key}/${page.to}" is no list of texts`);
      }
      if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(page.to)) throw new Error(`sources.yaml: "${page.to}" is not a path`);
      if (targets.has(page.to)) throw new Error(`sources.yaml: "${source.key}/${page.to}" twice`);
      targets.add(page.to);
    }
  }
  return sources;
}

/**
 * The address of a copied page on the website.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {object} page Entry of its pages.
 * @param {"de" | "en"} lang Language of the page.
 * @returns {string} Path with base and trailing slash.
 */
export function pageRoute(source, page, lang = "de") {
  return withBase(`${lang === "en" ? "en/" : ""}docs/referenz/${source.key}/${page.to}/`);
}

/**
 * The file with the English text of a page: "en_from" of the page, else docs/X becomes docs/en/X.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {object} page Entry of its pages.
 * @returns {string | null} Path in the repository; null when the source has no English files or
 *   the file lies outside docs/ and names none.
 */
export function englishFile(source, page) {
  if (!source.english) return null;
  if (page.en_from) return page.en_from;
  return page.from.startsWith("docs/") ? `docs/en/${page.from.slice("docs/".length)}` : null;
}

/**
 * The English view of a page, shaped like an entry of sources.yaml so that the German functions
 * can work on it: the English file, English sections and title.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {object} page Entry of its pages.
 * @returns {object} Page with "from" set to the English file (null when there is none).
 */
export function englishPage(source, page) {
  const view = { ...page, from: englishFile(source, page), title: page.title_en ?? page.title };
  const sections = page.sections_en ?? page.sections;
  if (sections) view.sections = sections;
  return view;
}

/**
 * The address of a copied file on the website.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {string} file Path in the repository.
 * @returns {string} Path with base.
 */
export function fileRoute(source, file) {
  return withBase(`generated/${source.key}/${file}`);
}

/**
 * Quotes a value for YAML front matter. JSON strings are valid YAML.
 *
 * @param {unknown} value Value.
 * @returns {string} Quoted value.
 */
function yamlValue(value) {
  return JSON.stringify(value);
}

/**
 * Builds the content of one copied page: front matter with the origin and the text. The origin
 * appears quietly at the end of the page (src/components/docs/EditLink.astro).
 *
 * The description comes from the first paragraph of the text (summary() in scripts/lib/markdown.mjs),
 * so search engines and llms.txt get one without a field in the source.
 *
 * @param {{title: string, body: string, description?: string, origin?: object, placeholder?: boolean}} page Parts.
 * @returns {string} Markdown file.
 */
function pageFile({ title, body, description = summary(body), origin, placeholder = false }) {
  const front = ["---", `title: ${yamlValue(title)}`, "editUrl: false"];
  if (description) front.push(`description: ${yamlValue(description)}`);
  if (origin) {
    front.push("source:");
    for (const [key, value] of Object.entries(origin)) front.push(`  ${key}: ${yamlValue(value)}`);
  }
  if (placeholder) front.push("pagefind: false");
  front.push("---", "");
  return `${front.join("\n")}\n${body.trim()}\n`;
}

/**
 * Description of a copied page: its first paragraph, or a sentence naming page and repository
 * when the text starts with lists or tables or its first paragraph is too short to say anything
 * (the site test asks for at least 20 characters).
 *
 * @param {string} body Text of the page.
 * @param {{title: string}} page Entry of sources.yaml (for English the English view).
 * @param {{repo: string}} source Source of the page.
 * @param {"de" | "en"} lang Language of the page.
 * @returns {string} The description.
 */
export function pageDescription(body, page, source, lang = "de") {
  const text = summary(body);
  if (text.length >= 20) return text;
  return lang === "en" ? `${page.title}: reference from ${source.repo}.` : `${page.title}: Referenz aus ${source.repo}.`;
}

/**
 * Collects for every copied text the anchors that lead to a page of the website.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {Map<string, string>} texts Files of the repository by path.
 * @param {"de" | "en"} lang "en" collects the English files and the addresses of the English pages. A page
 *   whose file is not in `texts` (not translated yet) only gets its whole-page target.
 * @param {Set<string>} skip Addresses ("to") of pages to leave out: English pages that became placeholders
 *   because their file does not fit sources.yaml. Links to them keep pointing at GitHub.
 * @returns {Map<string, string>} "<file>" or "<file>#<anchor>" to the address on the website.
 * @throws {Error} When the sections of a page are not in its file.
 */
export function linkTargets(source, texts, lang = "de", skip = new Set()) {
  const targets = new Map();
  for (const original of source.pages ?? []) {
    if (skip.has(original.to)) continue;
    const page = lang === "en" ? englishPage(source, original) : original;
    if (!page.from) continue;
    const route = pageRoute(source, original, lang);
    if (!texts.has(page.from)) {
      targets.set(page.from, route);
      continue;
    }
    if (!page.sections) targets.set(page.from, route);
    for (const [fileSlug, pageSlug] of pageAnchors(page, texts.get(page.from))) {
      targets.set(`${page.from}#${fileSlug}`, pageSlug ? `${route}#${pageSlug}` : route);
    }
  }
  return targets;
}

/**
 * Pairs the anchors of the headings in the file with the anchors they get on the page. GitHub
 * numbers equal headings across the whole file ("beispiel", "beispiel-1"), the website per page,
 * so a heading can have another anchor on the page than in the repository.
 *
 * @param {object} page Entry of the pages.
 * @param {string} text Content of the file named in "from".
 * @returns {[string, string | null][]} Anchor in the file and on the page; null when the heading
 *   became the page title, so that its anchor is the page itself.
 */
export function pageAnchors(page, text) {
  let fileSlugs;
  let body;
  let titleDropped;
  if (page.sections) {
    const cut = cutSections(text, page.sections);
    fileSlugs = cut.slugs;
    body = cut.text;
    titleDropped = page.sections.length === 1;
  } else {
    const all = headings(text);
    const title = all.find((heading) => heading.level === 1);
    // takeTitle drops the first level-one heading, it goes first here so that the rest pair up
    fileSlugs = title ? [title.slug, ...all.filter((heading) => heading !== title).map((heading) => heading.slug)] : all.map((heading) => heading.slug);
    body = takeTitle(text).body;
    titleDropped = Boolean(title);
  }
  const pageSlugs = headings(body).map((heading) => heading.slug);
  const pairs = [];
  if (titleDropped) pairs.push([fileSlugs[0], null]);
  fileSlugs.slice(titleDropped ? 1 : 0).forEach((slug, index) => pairs.push([slug, pageSlugs[index] ?? slug]));
  return pairs;
}

/**
 * Decodes a path from a link, keeping it as written when it holds a broken escape ("100%.md").
 *
 * @param {string} value Path as written.
 * @returns {string} Decoded path.
 */
function safeDecode(value) {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
}

/**
 * Turns one entry of the pages into Markdown for the website.
 *
 * @param {object} context Source, link targets, files to copy, the GitHub ref for links, and `bare`, files of pages not translated yet whose anchors do not exist (links to them lose the anchor).
 * @param {object} page Entry of the pages.
 * @param {string} text Content of the file named in "from".
 * @returns {string} Body of the page.
 */
export function convertPage({ source, targets, images, linkRef, bare = new Set() }, page, text) {
  const body = page.sections ? cutSections(text, page.sections).text : takeTitle(text).body;
  const listed = new Set(source.files ?? []);
  const blob = (file, anchor) =>
    `https://github.com/${source.repo}/blob/${linkRef}/${file}${anchor ? `#${anchor}` : ""}`;
  return rewriteTargets(body, (target, kind) => {
    if (isExternal(target)) return target;
    const { path: relative, anchor } = splitTarget(target);
    const file = relative === "" ? page.from : resolvePath(page.from, safeDecode(relative));
    if (kind === "image") {
      images.add(file);
      return fileRoute(source, file);
    }
    const direct = targets.get(anchor ? `${file}#${anchor}` : file);
    if (direct) return direct;
    const whole = anchor && targets.get(file);
    if (whole) return bare.has(file) ? whole : `${whole}#${anchor}`;
    if (listed.has(file)) return fileRoute(source, file);
    return blob(file, anchor);
  });
}

/**
 * Reads a file that may not exist yet (the English text of a page).
 *
 * @param {object} reader Reader from scripts/lib/source.mjs.
 * @param {string} file Path in the repository.
 * @returns {Promise<string | null>} The text, or null when the file does not exist.
 * @throws {Error} On every other read error.
 */
export async function readOptional(reader, file) {
  try {
    return await reader.readText(file);
  } catch (error) {
    if (error.code === "ENOENT" || /HTTP 404/.test(error.message)) return null;
    throw error;
  }
}

/**
 * Builds the English placeholder for a page whose English file does not exist yet.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {object} page Entry of its pages.
 * @returns {string} Markdown file.
 */
function notTranslated(source, page) {
  const title = page.title_en ?? page.title;
  const body =
    `:::caution[Not translated yet]\n` +
    `This page has not been translated yet. Read the [German version](${pageRoute(source, page)}).\n:::`;
  return pageFile({ title, body, description: `${title}: not translated yet, see the German page.`, placeholder: true });
}

/**
 * Copies one source: all pages in German and English, their images and the listed files.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {object} reader Reader from scripts/lib/source.mjs.
 * @param {string} root Root of the website repository.
 * @param {boolean} local True when the reader is a local checkout.
 * @returns {Promise<{releases: object[], englishMissing: string[], englishFailed: Map<string, string>}>} The
 *   release notes of the source, the addresses ("to") of the pages whose English file is missing, and the
 *   English pages whose file exists but could not be copied (sections or an image missing), "to" to the reason.
 *   Both kinds of English page become placeholders, they never make the source missing.
 * @throws {Error} When a German file, a section or an image is missing.
 */
async function copySource(source, reader, root, local) {
  const texts = new Map();
  for (const page of source.pages ?? []) {
    if (!texts.has(page.from)) texts.set(page.from, await reader.readText(page.from));
  }
  // English files are optional: the Tutti release with docs/en/ comes later than this code
  const englishTexts = new Map();
  for (const page of source.pages ?? []) {
    const file = englishFile(source, page);
    if (file && !englishTexts.has(file)) {
      const text = await readOptional(reader, file);
      if (text !== null) englishTexts.set(file, text);
    }
  }
  const targets = linkTargets(source, texts);
  // An English file that does not fit sources.yaml (sections_en missing or renamed) only costs its own page
  const englishFailed = new Map();
  for (const page of source.pages ?? []) {
    const view = englishPage(source, page);
    if (!view.from || !englishTexts.has(view.from)) continue;
    try {
      pageAnchors(view, englishTexts.get(view.from));
    } catch (error) {
      englishFailed.set(page.to, error.message);
    }
  }
  const englishTargets = linkTargets(source, englishTexts, "en", new Set(englishFailed.keys()));
  const bare = new Set((source.pages ?? []).map((page) => englishFile(source, page)).filter((file) => file && !englishTexts.has(file)));
  const images = new Set();
  // Links from a local checkout cannot name its state on GitHub, they point at the default branch
  const linkRef = local ? "HEAD" : reader.ref;
  const origin = (file) => ({
    repo: source.repo,
    file,
    ref: reader.ref,
    url: `https://github.com/${source.repo}/blob/${linkRef}/${file}`,
  });
  const pages = [];
  const englishPages = [];
  const englishMissing = [];
  // Converted English pages, written once their own images could be read
  const englishDrafts = [];
  for (const page of source.pages ?? []) {
    const body = convertPage({ source, targets, images, linkRef }, page, texts.get(page.from));
    const description = pageDescription(body, page, source);
    pages.push([page.to, pageFile({ title: page.title, body, description, origin: origin(page.from) })]);

    const view = englishPage(source, page);
    if (!view.from || !englishTexts.has(view.from)) {
      englishMissing.push(page.to);
      englishPages.push([page.to, notTranslated(source, page)]);
      continue;
    }
    if (englishFailed.has(page.to)) {
      englishPages.push([page.to, notTranslated(source, page)]);
      continue;
    }
    try {
      const pageImages = new Set();
      const english = convertPage({ source, targets: englishTargets, images: pageImages, linkRef, bare }, view, englishTexts.get(view.from));
      const content = pageFile({ title: view.title, body: english, description: pageDescription(english, view, source, "en"), origin: origin(view.from) });
      englishDrafts.push({ page, content, images: pageImages });
    } catch (error) {
      englishFailed.set(page.to, error.message);
      englishPages.push([page.to, notTranslated(source, page)]);
    }
  }
  const files = [...new Set([...(source.files ?? []), ...images])];
  const blobs = await Promise.all(files.map(async (file) => [file, await reader.readBytes(file)]));
  // Images only an English text uses are optional: a missing one turns that page into a placeholder
  const read = new Set(files);
  for (const { page, content, images: pageImages } of englishDrafts) {
    try {
      const own = [...pageImages].filter((file) => !read.has(file));
      const data = await Promise.all(own.map(async (file) => [file, await reader.readBytes(file)]));
      for (const [file] of data) read.add(file);
      blobs.push(...data);
      englishPages.push([page.to, content]);
    } catch (error) {
      englishFailed.set(page.to, error.message);
      englishPages.push([page.to, notTranslated(source, page)]);
    }
  }
  // Write only after everything was read, so that a failure leaves only placeholders behind
  for (const [dir, list] of [[DOCS_DIR, pages], [EN_DOCS_DIR, englishPages]]) {
    for (const [to, content] of list) {
      const target = path.join(root, dir, source.key, to, "index.md");
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, content);
    }
  }
  for (const [file, data] of blobs) {
    const target = path.join(root, FILES_DIR, source.key, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
  }
  const releases = source.releases
    ? (await reader.releases()).map((release) => ({ key: source.key, label: source.label, repo: source.repo, ...release }))
    : [];
  return { releases, englishMissing, englishFailed };
}

/**
 * Writes the placeholder pages of a source that could not be read, in German and English.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {string} root Root of the website repository.
 * @returns {Promise<void>}
 */
async function writePlaceholders(source, root) {
  for (const page of source.pages ?? []) {
    const body =
      `:::caution[Noch nicht übernommen]\n` +
      `Diese Seite wird beim Bau der Website aus [${source.repo}](https://github.com/${source.repo}) übernommen. ` +
      `Beim letzten Bau war die Quelle nicht erreichbar.\n:::`;
    const target = path.join(root, DOCS_DIR, source.key, page.to, "index.md");
    await mkdir(path.dirname(target), { recursive: true });
    const description = `${page.title}: Referenz aus ${source.repo}, beim letzten Bau nicht erreichbar.`;
    await writeFile(target, pageFile({ title: page.title, body, description, placeholder: true }));

    const title = page.title_en ?? page.title;
    const english =
      `:::caution[Not copied yet]\n` +
      `This page is copied from [${source.repo}](https://github.com/${source.repo}) when the website is built. ` +
      `The source was not reachable at the last build.\n:::`;
    const englishTarget = path.join(root, EN_DOCS_DIR, source.key, page.to, "index.md");
    await mkdir(path.dirname(englishTarget), { recursive: true });
    const englishDescription = `${title}: reference from ${source.repo}, not reachable at the last build.`;
    await writeFile(englishTarget, pageFile({ title, body: english, description: englishDescription, placeholder: true }));
  }
}

/**
 * Runs the whole copy and writes the state files.
 *
 * @param {ReturnType<typeof parseOptions>} options Options.
 * @param {{log: Function, warn: Function}} output Where messages go.
 * @returns {Promise<{missing: string[]}>} Keys of the sources that are placeholders.
 */
export async function sync(options, output = console) {
  const { root } = options;
  const sources = await loadSources(root);
  for (const dir of [DOCS_DIR, EN_DOCS_DIR, FILES_DIR, DATA_DIR]) await rm(path.join(root, dir), { recursive: true, force: true });
  await mkdir(path.join(root, DATA_DIR), { recursive: true });

  const state = [];
  const releases = [];
  const missing = [];
  for (const source of sources) {
    const local = options.local.get(source.key);
    let ref = null;
    let error = null;
    let englishMissing = [];
    try {
      if (!local && options.offline) throw new Error("offline");
      const reader = local ? localSource(local) : await githubSource(source.repo, source.ref);
      ref = reader.ref;
      const copied = await copySource(source, reader, root, Boolean(local));
      releases.push(...copied.releases);
      englishMissing = copied.englishMissing;
      output.log(`${source.key}: ${source.repo} ${ref}, ${(source.pages ?? []).length} pages`);
      if (source.english && englishMissing.length > 0) {
        output.warn(`::warning::${source.key}: ${englishMissing.length} of ${(source.pages ?? []).length} English pages not found, placeholders written (${englishMissing.join(", ")})`);
      }
      for (const [to, reason] of copied.englishFailed) {
        output.warn(`::warning::${source.key}: English page ${to} not copied (${reason}), placeholder written`);
      }
      // A failed English page is a placeholder as well, the state lists it with the missing ones
      englishMissing = [...englishMissing, ...copied.englishFailed.keys()];
    } catch (caught) {
      error = caught.message;
      missing.push(source.key);
      await rm(path.join(root, DOCS_DIR, source.key), { recursive: true, force: true });
      await rm(path.join(root, EN_DOCS_DIR, source.key), { recursive: true, force: true });
      await rm(path.join(root, FILES_DIR, source.key), { recursive: true, force: true });
      await writePlaceholders(source, root);
      // GitHub Actions shows ::warning:: lines as annotations of the run
      output.warn(`::warning::${source.key}: ${source.repo} not copied (${error}), placeholder pages written`);
    }
    state.push({
      key: source.key,
      label: source.label,
      repo: source.repo,
      ref,
      status: error ? "missing" : "ok",
      error,
      files: error ? [] : [...(source.files ?? [])],
      english: Boolean(source.english),
      english_missing: error ? (source.pages ?? []).map((page) => page.to) : englishMissing,
      pages: (source.pages ?? []).map((page) => ({
        to: page.to,
        title: page.title,
        title_en: page.title_en ?? page.title,
        group: page.group ?? null,
        area: page.area ?? null,
        route: pageRoute(source, page),
        route_en: pageRoute(source, page, "en"),
      })),
    });
  }
  releases.sort((first, second) => String(second.date).localeCompare(String(first.date)));
  await writeFile(path.join(root, DATA_DIR, "sources.json"), `${JSON.stringify(state, null, 2)}\n`);
  await writeFile(path.join(root, DATA_DIR, "releases.json"), `${JSON.stringify(releases, null, 2)}\n`);
  return { missing };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseOptions(process.argv.slice(2));
    const { missing } = await sync(options);
    if (options.strict && missing.length > 0) {
      console.error(`missing sources: ${missing.join(", ")}`);
      process.exit(1);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
