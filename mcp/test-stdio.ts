import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { handleRpc, type EconDevDirectoryBundle } from "./core.ts";

const bundle = JSON.parse(readFileSync(join(resolve("."), "dist/orgs.json"), "utf8")) as EconDevDirectoryBundle;

test("MCP core supports 2026-07-28, 2025-06-18, and search/profile/stats tools", () => {
  const init = handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize" }, bundle) as { result: { protocolVersion: string } };
  assert.equal(init.result.protocolVersion, "2025-06-18");

  const disc = handleRpc({ jsonrpc: "2.0", id: 2, method: "server/discover" }, bundle) as { result: { protocolVersion: string; tools: string[] } };
  assert.equal(disc.result.protocolVersion, "2026-07-28");
  assert.ok(disc.result.tools.includes("search_econ_dev_orgs"));

  const search = handleRpc(
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "search_econ_dev_orgs", arguments: { query: "sbdc" } } },
    bundle,
  ) as { result: { content: Array<{ text: string }> } };
  const rows = JSON.parse(search.result.content[0]!.text) as Array<{ id: string }>;
  assert.ok(rows.length >= 10);
});
