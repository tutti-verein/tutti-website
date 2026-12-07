/**
 * Tells which project pages exist in src/pages/. The English pages are written one after the
 * other, so navigation, footer and language switch only link an English page once it exists and
 * lead to the German one until then.
 */

import { alternate } from "../../scripts/lib/i18n.mjs";
import { basePath } from "../../scripts/lib/site.mjs";
import type { Lang } from "./site-data";

const files = Object.keys(import.meta.glob("../pages/**/*.astro"));

/** Addresses (without base, with slashes) of all pages in src/pages/, e.g. "/en/support/". */
const routes = new Set(
  files.map((file) => {
    const route = file.replace(/^\.\.\/pages\//, "").replace(/\.astro$/, "").replace(/(^|\/)index$/, "");
    return route ? `/${route}/` : "/";
  }),
);

/**
 * Tells whether a project page or a documentation page exists. Documentation pages always exist
 * in both languages (Starlight falls back to the German page).
 *
 * @param route Path without base, e.g. "/en/features/".
 * @returns True when the page is built.
 */
export function pageExists(route: string): boolean {
  return routes.has(route) || /^(\/en)?\/docs\//.test(route);
}

/**
 * Address for a link in a page of the given language: the English page when it exists, else the
 * German one. Targets that are no pair of a project page (documentation, other servers, files)
 * stay as they are.
 *
 * @param target Path without base or full URL, as written in site.yaml.
 * @param lang Language of the page that shows the link.
 * @returns The target to pass to href().
 */
export function linkFor(target: string, lang: Lang): string {
  if (lang !== "en" || !target.startsWith("/en/") || pageExists(target.split(/[?#]/)[0])) return target;
  return alternate(target, "de") ?? target;
}

/**
 * Turns the path of a request into the route used by the language pairs.
 *
 * @param pathname Path including the base path, e.g. "/tutti-website/en/support/".
 * @returns Path without base, e.g. "/en/support/".
 */
export function routeOf(pathname: string): string {
  const base = basePath();
  return pathname.startsWith(base) ? `/${pathname.slice(base.length)}` : pathname;
}

/**
 * Finds the counterpart of a page in the other language, if it is built.
 *
 * @param route Path without base of the current page.
 * @param lang Language of the current page.
 * @returns Both addresses (without base), or null when the page has no built counterpart.
 */
export function counterpart(route: string, lang: Lang): { lang: Lang; route: string } | null {
  const other: Lang = lang === "de" ? "en" : "de";
  const target = alternate(route, other);
  return target && pageExists(target) ? { lang: other, route: target } : null;
}
