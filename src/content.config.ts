/**
 * Content collection of the documentation for Starlight (src/content/docs/): the hand-written
 * guides and the reference pages that scripts/sync-sources.mjs copies from the repositories.
 * The data of the project pages is read by src/lib/site-data.ts.
 *
 * Reference pages carry their origin in "source"; src/components/docs/EditLink.astro shows it at
 * the end of the page.
 */

import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

/** Origin of a copied page: repository, file, release and the address of the file on GitHub. */
const source = z.object({ repo: z.string(), file: z.string(), ref: z.string(), url: z.string().url() });

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: z.object({ source: source.optional() }) }) }),
};
