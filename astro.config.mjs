/**
 * Astro configuration of the Tutti website.
 *
 * Two parts share one build: the project pages in src/pages/ (start page, apps, legal pages) with
 * their own layout, and the documentation below /docs/ with Starlight. The sidebar of the
 * documentation lists the hand-written guides by folder and the reference pages copied from
 * the repositories in the order of sources.yaml (scripts/sync-sources.mjs).
 *
 * For language models every page also exists as Markdown, listed in /llms.txt and joined in
 * /llms-full.txt (src/integrations/llms.mjs, after the build). Starlight's sitemap covers both
 * parts, src/pages/robots.txt.ts points crawlers to it.
 */

import { readFileSync } from "node:fs";

import { satteri } from "@astrojs/markdown-satteri";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { parse } from "yaml";

import { basePath, siteUrl } from "./scripts/lib/site.mjs";
import llms from "./src/integrations/llms.mjs";
import baseLinks from "./src/plugins/base-links.mjs";

/**
 * Builds the sidebar group "Referenz" from sources.yaml: one group per source, pages with a
 * "group" in a subgroup of their own. It reads the config, not the copied files, so the sidebar
 * looks the same when a source was unreachable.
 *
 * @returns {object[]} Sidebar items for Starlight.
 */
function referenceSidebar() {
  const { sources = [] } = parse(readFileSync(new URL("./sources.yaml", import.meta.url), "utf8"));
  return sources.map((source) => {
    const items = [];
    const groups = new Map();
    for (const page of source.pages ?? []) {
      const link = { label: page.title, slug: `docs/referenz/${source.key}/${page.to}` };
      if (!page.group) {
        items.push(link);
        continue;
      }
      if (!groups.has(page.group)) {
        const group = { label: page.group, collapsed: true, items: [] };
        groups.set(page.group, group);
        items.push(group);
      }
      groups.get(page.group).items.push(link);
    }
    return { label: source.label, collapsed: true, items };
  });
}

export default defineConfig({
  site: siteUrl(),
  base: basePath(),
  trailingSlash: "always",
  // Links starting with "/" in the guides get the base path (GitHub Pages without own domain)
  markdown: { processor: satteri({ hastPlugins: [baseLinks()] }) },
  // No telemetry, no prefetching of other pages, nothing loaded from other servers
  devToolbar: { enabled: false },
  integrations: [
    starlight({
      title: "Tutti",
      description: "Anleitungen und Referenz für Tutti, die selbst gehostete Vereinsverwaltung für Musikvereine.",
      logo: { src: "./src/assets/brand/tutti-zeichen.svg", alt: "Tutti" },
      favicon: "/favicon.svg",
      locales: { root: { label: "Deutsch", lang: "de" } },
      social: [{ icon: "github", label: "Quellcode auf GitHub", href: "https://github.com/tutti-verein/tutti" }],
      customCss: ["./src/styles/tokens.css", "./src/styles/starlight.css"],
      // Links every page to its Markdown copy written by the llms integration below
      routeMiddleware: "./src/route-data.ts",
      // The project pages bring their own 404 page in the same look as the start page
      disable404Route: true,
      components: {
        SiteTitle: "./src/components/docs/SiteTitle.astro",
        // Shows the origin of reference pages at the end of the page instead of an edit link
        EditLink: "./src/components/docs/EditLink.astro",
      },
      sidebar: [
        { label: "Überblick", slug: "docs" },
        { label: "Erste Schritte", items: [{ autogenerate: { directory: "docs/erste-schritte" } }] },
        { label: "Im Verein", items: [{ autogenerate: { directory: "docs/verein" } }] },
        { label: "Apps", items: [{ autogenerate: { directory: "docs/apps" } }] },
        { label: "Betrieb", items: [{ autogenerate: { directory: "docs/betrieb" } }] },
        { label: "Referenz", items: referenceSidebar() },
      ],
    }),
    // Markdown copies, llms.txt and llms-full.txt from the finished pages
    llms(),
  ],
});
