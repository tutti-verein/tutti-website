/**
 * Reads the data files of the project pages (src/data/*.yaml) and the state written by
 * scripts/sync-sources.mjs (src/data/generated/). Lists keep the order of their file, which is
 * the order on the pages.
 *
 * Every reader checks its file with a schema, so a typo stops the build with a clear message.
 * The generated files may be missing (build without sync), then the readers return empty lists.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { z } from "astro/zod";
import { parse } from "yaml";

import { alternate, localized } from "../../scripts/lib/i18n.mjs";
import { withBase } from "../../scripts/lib/site.mjs";

export { alternate, localized };

/** Language of a page: German at the root, English below /en/. */
export type Lang = "de" | "en";

const ROOT = process.cwd();
const link = z.object({ label: z.string(), href: z.string() });

/** English version of the texts in site.yaml; the stage label and all links to other servers stay shared. */
const siteEnglishSchema = z.object({
  tagline: z.string(),
  claim: z.string(),
  description: z.string(),
  stage: z.object({ text: z.string() }),
  navigation: z.array(link),
  footer: z.array(z.object({ title: z.string(), links: z.array(link) })),
});

const siteSchema = z.object({
  name: z.string(),
  tagline: z.string(),
  claim: z.string(),
  description: z.string(),
  repository: z.string().url(),
  issues: z.string().url(),
  security: z.string().url(),
  license: z.string().url(),
  image: z.string(),
  demo: z.union([z.string().url(), z.literal("")]),
  stage: z.object({ label: z.string(), text: z.string() }),
  contact: z.object({ support: z.string().email(), privacy: z.string().email() }),
  navigation: z.array(link),
  footer: z.array(z.object({ title: z.string(), links: z.array(link) })),
  en: siteEnglishSchema,
});

const legalSchema = z.object({
  approved: z.boolean(),
  updated: z.string(),
  owner: z.object({
    name: z.string(),
    street: z.string(),
    postcode: z.string(),
    city: z.string(),
    country: z.string(),
    email: z.string(),
  }),
  demo: z.object({
    proxy: z.object({ name: z.string(), address: z.string(), privacy: z.string().url() }),
  }),
  authority: z.object({ name: z.string(), url: z.string() }),
});

/** Path on the website or full URL; empty means "not available yet". */
const target = z.string().regex(/^(\/|https:\/\/|mailto:|$)/, "starts with /, https:// or mailto:");

const moduleSchema = z.object({
  id: z.string(),
  title: z.string(),
  icon: z.string(),
  summary: z.string(),
  status: z.enum(["available", "planned"]),
  docs: target.optional(),
  /** English texts; fields left out stay German (see localized()). */
  en: z.object({ title: z.string(), summary: z.string(), docs: target }).partial().optional(),
});

const featureSchema = z.object({
  id: z.string(),
  title: z.string(),
  icon: z.string(),
  /** Id of a module in modules.yaml, or "allgemein" for functions that belong to no single module. */
  module: z.string(),
  summary: z.string(),
  points: z.array(z.string()).default([]),
  docs: target.optional(),
  /** English texts; fields left out stay German (see localized()). */
  en: z
    .object({ title: z.string(), summary: z.string(), points: z.array(z.string()), docs: target })
    .partial()
    .optional(),
});

const appSchema = z.object({
  id: z.string(),
  name: z.string(),
  platforms: z.string(),
  store: z.enum(["apple", "google"]),
  url: target.default(""),
  summary: z.string(),
  en: z.object({ name: z.string(), platforms: z.string(), summary: z.string() }).partial().optional(),
});

const faqSchema = z.object({
  id: z.string(),
  question: z.string(),
  answer: z.string(),
  lang: z.enum(["de", "en"]).default("de"),
});

const screenshotSchema = z.object({
  id: z.string(),
  /** Id of a module in modules.yaml, or "allgemein". */
  module: z.string(),
  title: z.string(),
  caption: z.string(),
  light: z.string(),
  dark: z.string().optional(),
  device: z.enum(["desktop", "phone"]),
  hero: z.boolean().default(false),
  en: z.object({ title: z.string(), caption: z.string() }).partial().optional(),
});

const releaseSchema = z.object({
  key: z.string(),
  label: z.string(),
  repo: z.string(),
  tag: z.string(),
  name: z.string(),
  date: z.string().nullable(),
  url: z.string(),
  body: z.string(),
  prerelease: z.boolean().default(false),
});

const sourceSchema = z.object({
  key: z.string(),
  label: z.string(),
  repo: z.string(),
  ref: z.string().nullable(),
  status: z.enum(["ok", "missing"]),
  files: z.array(z.string()),
  /** Addresses ("to") of pages whose English file was not found at the last sync. */
  english_missing: z.array(z.string()).default([]),
});

/**
 * Reads and checks a YAML file below src/data/.
 *
 * @param name File name.
 * @param schema Schema of the content.
 * @returns The checked content.
 * @throws When the file is missing or does not match the schema.
 */
function readYaml<T extends z.ZodTypeAny>(name: string, schema: T): z.infer<T> {
  const file = path.join(ROOT, "src/data", name);
  const result = schema.safeParse(parse(readFileSync(file, "utf8")));
  if (!result.success) throw new Error(`src/data/${name}: ${result.error.message}`);
  return result.data;
}

/**
 * Reads a JSON file written by scripts/sync-sources.mjs.
 *
 * @param name File name below src/data/generated/.
 * @param schema Schema of one entry.
 * @returns The entries, empty when the file does not exist.
 */
function readGenerated<T extends z.ZodTypeAny>(name: string, schema: T): z.infer<T>[] {
  const file = path.join(ROOT, "src/data/generated", name);
  if (!existsSync(file)) return [];
  return z.array(schema).parse(JSON.parse(readFileSync(file, "utf8")));
}

/** Settings of the project pages. */
export const site = readYaml("site.yaml", siteSchema);

/**
 * Texts of the site settings in one language: tagline, claim, description, stage notice,
 * navigation and footer. English comes from the `en` block of site.yaml.
 *
 * @param lang Language of the page.
 * @returns The texts; the stage keeps its (shared) label.
 */
export function siteText(lang: Lang = "de") {
  if (lang === "en") return { ...site.en, stage: { label: site.stage.label, text: site.en.stage.text } };
  return { tagline: site.tagline, claim: site.claim, description: site.description, stage: site.stage, navigation: site.navigation, footer: site.footer };
}

/** Data of the legal pages. */
export const legal = readYaml("legal.yaml", legalSchema);

/** Modules of Tutti in the order of src/data/modules.yaml. */
export const modules = readYaml("modules.yaml", z.array(moduleSchema));

/** Id of the pseudo module that collects functions belonging to no single module. */
export const GENERAL_MODULE = "allgemein";

/** Functions of Tutti (src/data/features.yaml); each names a known module or "allgemein". */
export const features = readYaml("features.yaml", z.array(featureSchema)).map((feature) => {
  if (feature.module !== GENERAL_MODULE && !modules.some((entry) => entry.id === feature.module)) {
    throw new Error(`src/data/features.yaml: ${feature.id}: unknown module "${feature.module}"`);
  }
  return feature;
});

/** The native apps (src/data/apps.yaml). */
export const apps = readYaml("apps.yaml", z.array(appSchema));

/** Questions of the support pages (src/data/faq.yaml). */
export const faq = readYaml("faq.yaml", z.array(faqSchema));

/** Screenshots of the web interface (src/data/screenshots.yaml); each names a known module or "allgemein". */
export const screenshots = readYaml("screenshots.yaml", z.array(screenshotSchema)).map((shot) => {
  if (shot.module !== GENERAL_MODULE && !modules.some((entry) => entry.id === shot.module)) {
    throw new Error(`src/data/screenshots.yaml: ${shot.id}: unknown module "${shot.module}"`);
  }
  return shot;
});

/** Release notes of all sources with "releases: true", newest first. */
export const releases = readGenerated("releases.json", releaseSchema);

/** State of every source of the last sync. */
export const sources = readGenerated("sources.json", sourceSchema);

/**
 * Prefixes a path of the website with the base path; full URLs and mail links stay as they are.
 *
 * @param target Path from the root of the website or URL.
 * @returns Usable link.
 */
export function href(target: string): string {
  return target.startsWith("/") ? withBase(target) : target;
}

/**
 * Address of a file copied by the sync, or null when it is missing.
 *
 * @param file Path below public/generated/, e.g. "server/docs/screenshots/noten-desktop-hell.png".
 * @returns Path on the website or null.
 */
export function generatedFile(file: string): string | null {
  return existsSync(path.join(ROOT, "public/generated", file)) ? withBase(`generated/${file}`) : null;
}

/**
 * Writes a date from the data files the way readers of the page expect it: "28.11.2026" in
 * German, "28 November 2026" in English. A value that is no date (a placeholder of a draft)
 * stays as it is.
 *
 * @param value Date as YYYY-MM-DD.
 * @param lang Language of the page.
 * @returns The date for the page.
 */
export function formatDate(value: string, lang: "de" | "en" = "de"): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const options: Intl.DateTimeFormatOptions =
    lang === "de" ? { day: "2-digit", month: "2-digit", year: "numeric" } : { dateStyle: "long" };
  // Read and written in UTC, so the day never moves with the time zone of the build
  return new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`),
  );
}

/**
 * Tells whether a value still holds a placeholder in angle brackets.
 *
 * @param value Text from legal.yaml.
 * @returns True for values like "<Ort>".
 */
export function isPlaceholder(value: string): boolean {
  return /<[^>]*>/.test(value);
}
