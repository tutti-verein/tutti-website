/**
 * Structured data (JSON-LD, schema.org) for the project pages, built from src/data/*.yaml so that
 * it never says something the page does not: the start page describes the project as
 * Organization and Tutti as SoftwareApplication, the support pages their questions as FAQPage.
 * src/layouts/Site.astro writes the objects into the head (prop "structuredData").
 */

import { withBase } from "../../scripts/lib/site.mjs";
import { apps, faq, localized, releases, site, siteText, type Lang } from "./site-data";

/** One JSON-LD object. */
export type StructuredData = Record<string, unknown>;

/**
 * Full address of a path of the site.
 *
 * @param route Path from the root of the site.
 * @param origin Origin of the site (Astro.site).
 * @returns Absolute URL.
 */
function absolute(route: string, origin: URL): string {
  return new URL(withBase(route), origin).href;
}

/**
 * The project behind Tutti, with its GitHub organization, contact address and a ContactPoint
 * for customer support (German and English).
 *
 * @param origin Origin of the site (Astro.site).
 * @returns Organization with a stable @id for references.
 */
export function organization(origin: URL): StructuredData {
  const github = new URL(site.repository);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${absolute("/", origin)}#organization`,
    name: site.name,
    url: absolute("/", origin),
    logo: absolute("/apple-touch-icon.png", origin),
    email: site.contact.support,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: site.contact.support,
      availableLanguage: ["German", "English"],
    },
    sameAs: [`${github.origin}/${github.pathname.split("/")[1]}`],
  };
}

/**
 * Tutti as software: what it is, where it runs, that it costs nothing, its licence and, when the
 * sync found a release, its current version.
 *
 * @param origin Origin of the site (Astro.site).
 * @param lang Language of the page that carries the data (texts and addresses follow it).
 * @returns SoftwareApplication that names the organization as author.
 */
export function softwareApplication(origin: URL, lang: Lang = "de"): StructuredData {
  const text = siteText(lang);
  const prefix = lang === "en" ? "/en" : "";
  const server = releases.find((release) => release.key === "server");
  const systems = ["Linux (Docker)", ...apps.map((app) => localized(app, lang).platforms)];
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: site.name,
    alternateName: `${site.name}: ${text.tagline}`,
    description: text.description.trim(),
    url: absolute(`${prefix}/`, origin),
    applicationCategory: "BusinessApplication",
    operatingSystem: systems.join(", "),
    inLanguage: lang,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    license: site.license,
    installUrl: absolute(lang === "en" ? "/en/self-hosting/" : "/selbst-hosten/", origin),
    softwareHelp: absolute(`${prefix}/docs/`, origin),
    ...(server ? { softwareVersion: server.tag } : {}),
    author: { "@id": `${absolute("/", origin)}#organization` },
  };
}

/**
 * The frequent questions of one language as FAQPage, the same entries the page shows.
 *
 * @param lang Language of the support page.
 * @returns FAQPage with one Question per entry of src/data/faq.yaml.
 */
export function faqPage(lang: "de" | "en"): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: faq
      .filter((entry) => entry.lang === lang)
      .map((entry) => ({
        "@type": "Question",
        name: entry.question,
        acceptedAnswer: { "@type": "Answer", text: entry.answer },
      })),
  };
}

/**
 * Writes JSON-LD so that it can stand inside <script> without ending it early.
 *
 * @param data One object or several.
 * @returns JSON with "<" escaped.
 */
export function jsonLd(data: StructuredData | StructuredData[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
