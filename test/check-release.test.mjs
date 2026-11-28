/**
 * Tests for scripts/check-release.mjs: the legal pages only go online when the human approved
 * them and every placeholder is filled in. The real src/data/legal.yaml must fail until then.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

import { openPoints } from "../scripts/check-release.mjs";

const READY = {
  approved: true,
  updated: "2026-11-28",
  owner: { name: "Erika Beispiel", street: "Musterweg 1", postcode: "12345", city: "Beispielstadt" },
  email: "kontakt@example.org",
  authority: { name: "Landesamt für Datenschutz", url: "https://example.org/" },
};

test("complete and approved data is ready", () => {
  assert.deepEqual(openPoints(READY), []);
});

test("every open point is named", () => {
  assert.deepEqual(openPoints({ ...READY, approved: false }), ["approved is not true"]);
  assert.deepEqual(openPoints({ ...READY, approved: "yes" }), ["approved is not true"]);
  assert.deepEqual(openPoints({ ...READY, owner: { ...READY.owner, city: "<Ort>" } }), [
    "owner.city still is a placeholder: <Ort>",
  ]);
  assert.deepEqual(openPoints({ ...READY, updated: "28.11.2026" }), ["updated is no date (YYYY-MM-DD): 28.11.2026"]);
  assert.deepEqual(openPoints({ ...READY, updated: undefined }), ["updated is missing"]);
});

test("the draft in the repository is not ready", async () => {
  const file = fileURLToPath(new URL("../src/data/legal.yaml", import.meta.url));
  const legal = parse(await readFile(file, "utf8"));
  if (legal.approved === true) return;
  assert.ok(openPoints(legal).length > 0);
  const run = spawnSync(process.execPath, [fileURLToPath(new URL("../scripts/check-release.mjs", import.meta.url)), file]);
  assert.equal(run.status, 1);
  assert.match(String(run.stderr), /not ready to publish/);
});
