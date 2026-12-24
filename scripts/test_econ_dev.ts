import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build, normalizedUrlKey, ROOT, selfTest } from "./validate_and_build.ts";

test("economic development directory builds deterministically with unique host+path keys", () => {
  selfTest();
  const count = build(ROOT, { check: true });
  assert.ok(count >= 40, `expected >= 40 SBDC/EDO orgs, got ${count}`);
  const bundle = JSON.parse(readFileSync(join(ROOT, "dist/orgs.json"), "utf8"));
  assert.equal(bundle.orgs.length, count);
  assert.equal(bundle.core_register_ui, true);
  assert.equal(bundle.claim_url, "https://coloradostartups.org/account/#claims");
  const keys = new Set(bundle.orgs.map((o: { website: string }) => normalizedUrlKey(o.website)));
  assert.equal(keys.size, count);
});
