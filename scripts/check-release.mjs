#!/usr/bin/env node
/**
 * Checks before publishing that the legal pages are ready: src/data/legal.yaml is approved by the
 * human and holds no placeholder in angle brackets any more. The Pages workflow runs it before
 * the build, so a draft Impressum never goes online. Exits with 1 and names every open point.
 *
 * Usage: node scripts/check-release.mjs [path/to/legal.yaml]
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Lists every value of a nested object with its path.
 *
 * @param {unknown} value Object, list or value.
 * @param {string} prefix Path of the value.
 * @returns {[string, unknown][]} Pairs of path and value.
 */
function leaves(value, prefix = "") {
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) => leaves(child, prefix ? `${prefix}.${key}` : key));
  }
  return [[prefix, value]];
}

/**
 * Finds what keeps the legal data from being published.
 *
 * @param {object} legal Content of legal.yaml.
 * @returns {string[]} Open points, empty when ready.
 */
export function openPoints(legal) {
  const points = [];
  if (legal?.approved !== true) points.push("approved is not true");
  if (!legal?.updated) points.push("updated is missing");
  for (const [key, value] of leaves(legal)) {
    if (typeof value === "string" && /<[^>]*>/.test(value)) points.push(`${key} still is a placeholder: ${value}`);
  }
  if (typeof legal?.updated === "string" && !/[<>]/.test(legal.updated) && !/^\d{4}-\d{2}-\d{2}$/.test(legal.updated)) {
    points.push(`updated is no date (YYYY-MM-DD): ${legal.updated}`);
  }
  return points;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ?? path.join(ROOT, "src/data/legal.yaml");
  const points = openPoints(parse(await readFile(file, "utf8")));
  if (points.length > 0) {
    console.error(`${path.relative(ROOT, file)} is not ready to publish:`);
    for (const point of points) console.error(`- ${point}`);
    process.exit(1);
  }
  console.log("legal pages ready");
}
