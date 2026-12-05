/**
 * Route middleware of Starlight (routeMiddleware in astro.config.mjs): adds to the head of every
 * documentation page the link to its Markdown copy, which src/integrations/llms.mjs writes after
 * the build. The project pages get the same link from src/layouts/Site.astro.
 */

import { defineRouteMiddleware } from "@astrojs/starlight/route-data";

import { markdownHref } from "../scripts/lib/llms.mjs";
import { basePath } from "../scripts/lib/site.mjs";

/**
 * Adds <link rel="alternate" type="text/markdown"> for the current page.
 *
 * @param context Context of the route with Starlight's route data in locals.
 * @returns Nothing, the head entries are changed in place.
 */
export const onRequest = defineRouteMiddleware((context) => {
  context.locals.starlightRoute.head.push({
    tag: "link",
    attrs: { rel: "alternate", type: "text/markdown", href: markdownHref(context.url.pathname, basePath()) },
  });
});
