#!/usr/bin/env node
/**
 * Copies the texts and files listed in sources.yaml from their repositories into the website.
 *
 * Runs before every build (npm run build). It writes
 *   src/content/docs/docs/referenz/<key>/<page>/index.md   one Starlight page per entry
 *   public/generated/<key>/<path>                          images of those pages and listed files
 *   src/data/generated/sources.json, releases.json         state of each source, release notes
 * and deletes what an earlier run left there. Links between copied texts lead to their pages on
 * the website, links to anything else to the file on GitHub at the same version.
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
 * @throws {Error} When an entry lacks a field or a key or address appears twice.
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
    const targets = new Set();
    for (const page of source.pages ?? []) {
      for (const field of ["to", "title", "from"]) {
        if (!page[field]) throw new Error(`sources.yaml: a page of "${source.key}" lacks "${field}"`);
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
 * @returns {string} Path with base and trailing slash.
 */
export function pageRoute(source, page) {
  return withBase(`docs/referenz/${source.key}/${page.to}/`);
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
 * @param {{title: string}} page Entry of sources.yaml.
 * @param {{repo: string}} source Source of the page.
 * @returns {string} The description.
 */
export function pageDescription(body, page, source) {
  const text = summary(body);
  return text.length >= 20 ? text : `${page.title}: Referenz aus ${source.repo}.`;
}

/**
 * Collects for every copied text the anchors that lead to a page of the website.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {Map<string, string>} texts Files of the repository by path.
 * @returns {Map<string, string>} "<file>" or "<file>#<anchor>" to the address on the website.
 */
export function linkTargets(source, texts) {
  const targets = new Map();
  for (const page of source.pages ?? []) {
    const route = pageRoute(source, page);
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
 * @param {object} context Source, reader, link targets, files to copy and the GitHub ref for links.
 * @param {object} page Entry of the pages.
 * @param {string} text Content of the file named in "from".
 * @returns {string} Body of the page.
 */
export function convertPage({ source, targets, images, linkRef }, page, text) {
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
    if (whole) return `${whole}#${anchor}`;
    if (listed.has(file)) return fileRoute(source, file);
    return blob(file, anchor);
  });
}

/**
 * Copies one source: all pages, their images and the listed files.
 *
 * @param {object} source Entry of sources.yaml.
 * @param {object} reader Reader from scripts/lib/source.mjs.
 * @param {string} root Root of the website repository.
 * @param {boolean} local True when the reader is a local checkout.
 * @returns {Promise<object[]>} The release notes of the source.
 * @throws {Error} When a file, a section or an image is missing.
 */
async function copySource(source, reader, root, local) {
  const texts = new Map();
  for (const page of source.pages ?? []) {
    if (!texts.has(page.from)) texts.set(page.from, await reader.readText(page.from));
  }
  const targets = linkTargets(source, texts);
  const images = new Set();
  // Links from a local checkout cannot name its state on GitHub, they point at the default branch
  const linkRef = local ? "HEAD" : reader.ref;
  const pages = [];
  for (const page of source.pages ?? []) {
    const body = convertPage({ source, targets, images, linkRef }, page, texts.get(page.from));
    const origin = {
      repo: source.repo,
      file: page.from,
      ref: reader.ref,
      url: `https://github.com/${source.repo}/blob/${linkRef}/${page.from}`,
    };
    const description = pageDescription(body, page, source);
    pages.push([page, pageFile({ title: page.title, body, description, origin })]);
  }
  const files = [...new Set([...(source.files ?? []), ...images])];
  const blobs = await Promise.all(files.map(async (file) => [file, await reader.readBytes(file)]));
  // Write only after everything was read, so that a failure leaves only placeholders behind
  for (const [page, content] of pages) {
    const target = path.join(root, DOCS_DIR, source.key, page.to, "index.md");
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  for (const [file, data] of blobs) {
    const target = path.join(root, FILES_DIR, source.key, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
  }
  if (!source.releases) return [];
  return (await reader.releases()).map((release) => ({ key: source.key, label: source.label, repo: source.repo, ...release }));
}

/**
 * Writes the placeholder pages of a source that could not be read.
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
  for (const dir of [DOCS_DIR, FILES_DIR, DATA_DIR]) await rm(path.join(root, dir), { recursive: true, force: true });
  await mkdir(path.join(root, DATA_DIR), { recursive: true });

  const state = [];
  const releases = [];
  const missing = [];
  for (const source of sources) {
    const local = options.local.get(source.key);
    let ref = null;
    let error = null;
    try {
      if (!local && options.offline) throw new Error("offline");
      const reader = local ? localSource(local) : await githubSource(source.repo, source.ref);
      ref = reader.ref;
      releases.push(...(await copySource(source, reader, root, Boolean(local))));
      output.log(`${source.key}: ${source.repo} ${ref}, ${(source.pages ?? []).length} pages`);
    } catch (caught) {
      error = caught.message;
      missing.push(source.key);
      await rm(path.join(root, DOCS_DIR, source.key), { recursive: true, force: true });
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
      pages: (source.pages ?? []).map((page) => ({ to: page.to, title: page.title, group: page.group ?? null, route: pageRoute(source, page) })),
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
