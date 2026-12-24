import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { EconDevDirectoryBundle } from "../../mcp/core.ts";
import { handleMcpPost, handleRequest } from "../src/index.ts";

const bundle = JSON.parse(readFileSync(join(resolve("."), "dist/orgs.json"), "utf8")) as EconDevDirectoryBundle;

test("worker reference serves /orgs.json, /stats.json, and /mcp POST", async () => {
  const orgsRes = handleRequest(new Request("https://example.org/orgs.json"), bundle);
  assert.equal(orgsRes.status, 200);
  const statsRes = handleRequest(new Request("https://example.org/stats.json"), bundle);
  const stats = (await statsRes.json()) as { org_count: number; claim_url: string };
  assert.equal(stats.org_count, bundle.orgs.length);
  assert.equal(stats.claim_url, "https://coloradostartups.org/account/#claims");

  const mcpRes = await handleMcpPost(
    new Request("https://example.org/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) }),
    bundle,
  );
  assert.equal(mcpRes.status, 200);
});
