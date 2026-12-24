#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handleRpc, type EconDevDirectoryBundle } from "./core.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const bundle = JSON.parse(readFileSync(join(ROOT, "dist/orgs.json"), "utf8")) as EconDevDirectoryBundle;

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed) as Record<string, unknown>;
    process.stdout.write(`${JSON.stringify(handleRpc(req, bundle))}\n`);
  } catch {
    process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`);
  }
});
