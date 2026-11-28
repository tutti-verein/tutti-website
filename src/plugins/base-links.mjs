/**
 * Markdown plugin: puts the base path in front of links and images that start with "/" in the
 * Markdown of the documentation, so that the guides can write "/docs/verein/" and still work when
 * the site lives below a path ("/tutti-website/" on GitHub Pages without its own domain).
 * Registered in astro.config.mjs as a hast plugin of Sätteri, Astro's Markdown processor. With
 * the base "/" it is left out.
 *
 * Pages copied by scripts/sync-sources.mjs already contain the base and are left alone.
 * Components in MDX (LinkCard) are not covered: their href is written relative ("verein/").
 */

import { basePath } from "../../scripts/lib/site.mjs";

/**
 * Adds the base to one address when it is a path of the site without it.
 *
 * @param {unknown} value Attribute value.
 * @param {string} base Base path with slashes at both ends.
 * @returns {unknown} The new value, or the old one when nothing changes.
 */
export function withBasePath(value, base) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return value;
  if (value.startsWith(base) || value === base.slice(0, -1)) return value;
  return `${base}${value.slice(1)}`;
}

/**
 * Creates the plugin for the current base path.
 *
 * @param {string} base Base path with slashes at both ends, from scripts/lib/site.mjs by default.
 * @returns {object | null} Hast plugin for Sätteri, null when the base is "/".
 */
export default function baseLinks(base = basePath()) {
  if (base === "/") return null;
  return {
    name: "tutti-base-links",
    element: {
      filter: ["a", "img", "source"],
      visit(node, ctx) {
        for (const key of ["href", "src"]) {
          const value = node.properties?.[key];
          const changed = withBasePath(value, base);
          if (changed !== value) ctx.setProperty(node, key, changed);
        }
      },
    },
  };
}
