/**
 * Readers for the repositories in sources.yaml: one reads a release from GitHub, one a local
 * checkout (for development and the tests). scripts/sync-sources.mjs only talks to this interface:
 * `ref`, `readText(path)`, `readBytes(path)` and `releases()`.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

const API = "https://api.github.com";
const RAW = "https://raw.githubusercontent.com";

/**
 * Builds the request headers for GitHub. A token (GITHUB_TOKEN, set in the Pages workflow) raises
 * the rate limit of the API, without one 60 requests per hour are enough for a build.
 *
 * @returns {Record<string, string>} Headers for fetch.
 */
function githubHeaders() {
  const headers = { "User-Agent": "tutti-website-sync", Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
}

/**
 * Fetches a URL and fails on every answer other than 200.
 *
 * @param {string} url Address.
 * @param {Record<string, string>} headers Request headers.
 * @returns {Promise<Response>} The answer.
 * @throws {Error} On network errors and other status codes.
 */
async function fetchOk(url, headers) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

/**
 * Opens a repository on GitHub at a release, tag or branch.
 *
 * @param {string} repo "<owner>/<name>".
 * @param {string} ref "latest-release" or a tag or branch.
 * @returns {Promise<object>} Reader with the resolved ref.
 * @throws {Error} When the repository or its latest release cannot be found.
 */
export async function githubSource(repo, ref) {
  const headers = githubHeaders();
  let resolved = ref;
  if (ref === "latest-release") {
    const release = await (await fetchOk(`${API}/repos/${repo}/releases/latest`, headers)).json();
    resolved = release.tag_name;
  }
  const raw = (file) => `${RAW}/${repo}/${encodeURIComponent(resolved)}/${file}`;
  return {
    ref: resolved,
    async readText(file) {
      return (await fetchOk(raw(file), headers)).text();
    },
    async readBytes(file) {
      return Buffer.from(await (await fetchOk(raw(file), headers)).arrayBuffer());
    },
    async releases() {
      const list = await (await fetchOk(`${API}/repos/${repo}/releases?per_page=20`, headers)).json();
      return list
        .filter((release) => !release.draft)
        .map((release) => ({
          tag: release.tag_name,
          name: release.name || release.tag_name,
          date: release.published_at,
          url: release.html_url,
          body: release.body ?? "",
          prerelease: release.prerelease,
        }));
    },
  };
}

/**
 * Opens a local checkout. The files are read as they are on disk; releases are not known there.
 *
 * @param {string} directory Root of the checkout.
 * @param {string} ref Name shown as version, e.g. "lokal".
 * @returns {object} Reader.
 */
export function localSource(directory, ref = "lokal") {
  const full = (file) => {
    const target = path.resolve(directory, file);
    if (!target.startsWith(path.resolve(directory) + path.sep)) throw new Error(`${file}: outside the checkout`);
    return target;
  };
  return {
    ref,
    readText: (file) => readFile(full(file), "utf8"),
    readBytes: (file) => readFile(full(file)),
    releases: async () => [],
  };
}
