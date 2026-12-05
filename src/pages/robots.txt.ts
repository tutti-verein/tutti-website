/**
 * /robots.txt, written at build time. Every crawler may read the whole site, AI crawlers
 * (GPTBot, ClaudeBot, PerplexityBot, Google-Extended and others) included: decision of
 * 05.12.2026 in tutti-website#20. The sitemap and the summary for language models are named, so
 * crawlers find every page. The addresses follow SITE_URL and BASE_PATH (scripts/lib/site.mjs).
 * Crawlers read robots.txt only at the root of a domain, so it takes effect with the own domain
 * (base "/"), not below a sub-path such as /tutti-website/.
 */

import type { APIRoute } from "astro";

import { siteUrl, withBase } from "../../scripts/lib/site.mjs";

/**
 * Answers the request for /robots.txt.
 *
 * @returns The file as plain text.
 */
export const GET: APIRoute = () => {
  const body = [
    "# All crawlers are welcome, AI crawlers included (tutti-website#20)",
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${siteUrl()}${withBase("/sitemap-index.xml")}`,
    "",
    `# Summary for language models: ${siteUrl()}${withBase("/llms.txt")}`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
