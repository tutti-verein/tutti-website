/**
 * Astro integration that makes the built site readable for language models (llmstxt.org). After
 * every build it writes into dist/:
 *
 *   <page>.md        every page as Markdown ("/funktionen/" → "/funktionen.md", start page "/index.md")
 *   llms.txt         name, summary and one link per Markdown page, in the order of the site
 *   llms-full.txt    all pages in one Markdown document
 *
 * It works on the finished HTML, so project pages, guides and the reference copied from the
 * repositories (sources.yaml) all come along without extra steps. The pages point to their copy
 * with <link rel="alternate" type="text/markdown"> (src/layouts/Site.astro, src/route-data.ts).
 * The conversion itself lives in scripts/lib/llms.mjs. In "astro dev" the files do not exist.
 */

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

import { linkOrder, llmsFull, llmsIndex, markdownHref, pageToMarkdown, sections } from "../../scripts/lib/llms.mjs";
import { basePath, siteUrl } from "../../scripts/lib/site.mjs";

// Legal pages go to the section "Optional" of llms.txt; they matter only for the operator.
// Keep in step with the group "Rechtliches" in src/data/site.yaml and REQUIRED in test/site/build.test.mjs.
const LEGAL = ["impressum/", "datenschutz/", "datenschutz/app/", "en/privacy/app/"];

/**
 * Lists the pages of the build as routes: "index.html" → "", "app/index.html" → "app/".
 * The error page is no page of its own.
 *
 * @param {string} dir Output folder of the build.
 * @returns {Promise<string[]>} Routes without base path.
 */
async function routes(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name === "index.html")
    .map((entry) => path.relative(dir, entry.parentPath).split(path.sep).join("/"))
    .filter((route) => !route.startsWith("_astro") && !route.startsWith("pagefind"))
    .map((route) => (route ? `${route}/` : ""))
    .sort();
}

/**
 * Creates the integration.
 *
 * @returns {import("astro").AstroIntegration} The integration for astro.config.mjs.
 */
export default function llms() {
  return {
    name: "tutti-llms",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const base = basePath();
        const origin = siteUrl();
        const root = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
        const site = parse(await readFile(path.join(root, "src/data/site.yaml"), "utf8"));

        const pages = [];
        for (const route of await routes(out)) {
          const html = await readFile(path.join(out, route, "index.html"), "utf8");
          const page = pageToMarkdown(html, { origin });
          if (!page) continue;
          const file = markdownHref(`${base}${route}`, base).slice(base.length);
          await writeFile(path.join(out, file), page.markdown);
          pages.push({ ...page, route, url: `${origin}${base}${file}`, page: `${origin}${base}${route}` });
        }

        // Reading order: navigation and footer of the project pages, then the documentation's sidebar
        const projectLinks = [...site.navigation, ...site.footer.flatMap((group) => group.links)]
          .map((link) => link.href)
          .filter((href) => href.startsWith("/"))
          .map((href) => href.slice(1));
        const docs = await readFile(path.join(out, "docs/index.html"), "utf8").catch(() => "");
        const order = ["", ...projectLinks, ...linkOrder(docs, "#starlight__sidebar", base)];
        const groups = sections(pages, { order: [...new Set(order)], legal: LEGAL });

        const head = {
          name: `${site.name}: ${site.tagline}`,
          summary: site.description.trim(),
          details: [
            `Website und Dokumentation von ${site.name}. Quellcode: ${site.repository}`,
            "",
            "Jede Seite gibt es auch als Markdown: Statt des abschließenden Schrägstrichs `.md` an die Adresse " +
              `hängen (${origin}${base}docs/ → ${origin}${base}docs.md, die Startseite ist ${origin}${base}index.md). ` +
              `Alle Seiten in einem Dokument: ${origin}${base}llms-full.txt`,
          ].join("\n"),
        };
        await writeFile(path.join(out, "llms.txt"), llmsIndex(head, groups));
        await writeFile(path.join(out, "llms-full.txt"), llmsFull(head, groups));
        logger.info(`${pages.length} Markdown pages, llms.txt and llms-full.txt written`);
      },
    },
  };
}
