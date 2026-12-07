/**
 * Route middleware of Starlight (routeMiddleware in astro.config.mjs): adds to the head of every
 * documentation page the link to its Markdown copy, which src/integrations/llms.mjs writes after
 * the build. The project pages get the same link from src/layouts/Site.astro. On English pages the
 * site title leads to the English start page, or to the German one until it exists.
 */

import { defineRouteMiddleware } from "@astrojs/starlight/route-data";

import { markdownHref } from "../scripts/lib/llms.mjs";
import { basePath, withBase } from "../scripts/lib/site.mjs";
import { linkFor } from "./lib/pages";

/**
 * Adds <link rel="alternate" type="text/markdown"> for the current page and, on English pages,
 * points the site title to the English start page.
 *
 * @param context Context of the route with Starlight's route data in locals.
 * @returns Nothing, the head entries are changed in place.
 */
export const onRequest = defineRouteMiddleware((context) => {
  if (context.locals.starlightRoute.locale === "en") context.locals.starlightRoute.siteTitleHref = withBase(linkFor("/en/", "en"));
  context.locals.starlightRoute.head.push({
    tag: "link",
    attrs: { rel: "alternate", type: "text/markdown", href: markdownHref(context.url.pathname, basePath()) },
  });
});
