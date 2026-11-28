/**
 * Address of the published site, shared by astro.config.mjs and scripts/sync-sources.mjs.
 *
 * With its own domain the site lives at "/". Without one, GitHub Pages serves it below the
 * repository name ("/tutti-website/"); the Pages workflow passes both values from
 * actions/configure-pages as SITE_URL and BASE_PATH.
 */

/**
 * The origin of the site, used for canonical links and the sitemap.
 *
 * @returns {string} URL without trailing slash.
 */
export function siteUrl() {
  return (process.env.SITE_URL || "https://tutti-verein.app").replace(/\/+$/, "");
}

/**
 * The path below the origin, always with a slash at both ends.
 *
 * @returns {string} For example "/" or "/tutti-website/".
 */
export function basePath() {
  const trimmed = (process.env.BASE_PATH || "/").replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

/**
 * Prefixes a path of the site with the base path.
 *
 * @param {string} route Path from the root of the site, with or without leading slash.
 * @returns {string} Path including the base.
 */
export function withBase(route) {
  return `${basePath()}${route.replace(/^\/+/, "")}`;
}
