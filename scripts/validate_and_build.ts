#!/usr/bin/env node
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CLAIM_URL, REGION_SLUGS, type EconDevOrgRecord } from "../mcp/core.ts";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const ORG_TYPES = new Set([
  "sbdc-office",
  "state-agency-program",
  "regional-edd",
  "municipal-county-edo",
  "regional-edo",
  "chamber-edc",
  "statewide-association",
]);

const AGGREGATORS = new Set([
  "crunchbase.com",
  "pitchbook.com",
  "cbinsights.com",
  "tracxn.com",
  "zoominfo.com",
  "owler.com",
  "apollo.io",
  "rocketreach.co",
  "linkedin.com",
  "wikipedia.org",
]);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REGIONS = new Set<string>(REGION_SLUGS);

export function normalizedUrlKey(raw: string): string {
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:") throw new Error(`URL must use HTTPS: ${raw}`);
  if (parsed.username || parsed.password) throw new Error(`URL must not embed credentials: ${raw}`);
  let host = parsed.hostname.toLowerCase();
  while (host.endsWith(".")) host = host.slice(0, -1);
  if (host.startsWith("www.")) host = host.slice(4);
  for (const blocked of AGGREGATORS) {
    if (host === blocked || host.endsWith(`.${blocked}`)) {
      throw new Error(`aggregator host forbidden: ${host}`);
    }
  }
  const pathname = parsed.pathname.replace(/\/+$/, "");
  return `${host}${pathname}`;
}

export function loadOrgYaml(text: string, filename: string): EconDevOrgRecord {
  const lines = text.split(/\r?\n/);
  const data: Record<string, unknown> = {};
  let currentListKey: string | null = null;

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;
    if (rawLine.startsWith("  - ") && currentListKey) {
      const rawVal = rawLine.slice(4).trim();
      const val = rawVal.startsWith('"') ? JSON.parse(rawVal) : rawVal;
      (data[currentListKey] as string[]).push(String(val));
      continue;
    }
    const sep = rawLine.indexOf(":");
    if (sep < 0) throw new Error(`${filename}: invalid YAML line`);
    const key = rawLine.slice(0, sep).trim();
    const rest = rawLine.slice(sep + 1).trim();
    if (!rest) {
      data[key] = [];
      currentListKey = key;
    } else {
      currentListKey = null;
      if (rest.startsWith('"')) data[key] = JSON.parse(rest);
      else if (/^-?[0-9]+(?:\.[0-9]+)?$/.test(rest)) data[key] = Number(rest);
      else data[key] = rest;
    }
  }

  const id = String(data.id ?? "");
  assert.ok(SLUG.test(id) && filename === `${id}.yaml`, `${filename}: id mismatch`);
  const name = String(data.name ?? "");
  assert.ok(name.length > 0 && !name.includes("@"), `${filename}: invalid name`);
  const website = String(data.website ?? "");
  normalizedUrlKey(website);
  const region = String(data.region ?? "");
  assert.ok(REGIONS.has(region), `${filename}: invalid region ${region}`);
  const orgType = String(data.org_type ?? "");
  assert.ok(ORG_TYPES.has(orgType), `${filename}: invalid org_type ${orgType}`);
  const description = String(data.description ?? "");
  assert.ok(description.endsWith(".") && !description.includes("@"), `${filename}: description must end with period and omit emails`);
  const sources = Array.isArray(data.sources) ? (data.sources as string[]) : [];
  assert.ok(sources.length > 0, `${filename}: sources required`);
  for (const s of sources) normalizedUrlKey(s);
  const focusAreas = Array.isArray(data.focus_areas) ? (data.focus_areas as string[]) : [];
  assert.ok(focusAreas.length > 0, `${filename}: focus_areas required`);
  const hqCity = String(data.hq_city ?? "");
  assert.ok(hqCity.length > 0 && !hqCity.includes("@"), `${filename}: invalid hq_city`);
  if ("address" in data) {
    const address = String(data.address ?? "");
    assert.ok(address.length > 0 && !address.includes("@"), `${filename}: invalid address`);
  }
  if ("lat" in data || "lon" in data) {
    const lat = Number(data.lat);
    const lon = Number(data.lon);
    assert.ok(Number.isFinite(lat) && lat >= -90 && lat <= 90, `${filename}: invalid lat`);
    assert.ok(Number.isFinite(lon) && lon >= -180 && lon <= 180, `${filename}: invalid lon`);
  }
  if ("geo_source" in data) {
    normalizedUrlKey(String(data.geo_source ?? ""));
  }

  return data as unknown as EconDevOrgRecord;
}

function writeOrCheck(filePath: string, content: string, checkOnly: boolean): void {
  if (checkOnly) {
    const actual = existsSync(filePath) ? readFileSync(filePath, "utf8") : "";
    if (actual !== content) throw new Error(`stale artifact: ${filePath}`);
    return;
  }
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, content, "utf8");
}

export function build(root: string = ROOT, options: { check?: boolean } = {}): number {
  const orgsDir = join(root, "data/orgs");
  const files = readdirSync(orgsDir).filter((f) => f.endsWith(".yaml")).sort();
  assert.ok(files.length >= 20, "expected at least 20 Colorado SBDC and EDO records");

  const records: EconDevOrgRecord[] = [];
  const seenKeys = new Set<string>();
  for (const file of files) {
    const rec = loadOrgYaml(readFileSync(join(orgsDir, file), "utf8"), file);
    const key = normalizedUrlKey(rec.website);
    if (seenKeys.has(key)) throw new Error(`duplicate normalized URL key: ${key}`);
    seenKeys.add(key);
    records.push(rec);
  }
  records.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.id.localeCompare(b.id));

  const tracks = JSON.parse(readFileSync(join(root, "rubric/tracks.json"), "utf8")) as {
    core_register_ui: boolean;
    keeper: { disclosure: string };
    tracks: Array<{ id: string; criteria?: Array<{ id: string; weight: number }> }>;
  };
  const karmaTrack = tracks.tracks.find((t) => t.id === "impact-karma");
  assert.ok(karmaTrack && Array.isArray(karmaTrack.criteria) && karmaTrack.criteria.length === 7, "7 karma criteria required");
  const weightSum = karmaTrack.criteria.reduce((sum, c) => sum + c.weight, 0);
  assert.ok(Math.abs(weightSum - 1.0) < 1e-6, `criteria weights must sum to 1.00 (got ${weightSum})`);

  const editionText = readFileSync(join(root, "data/editions/2026-directory.yaml"), "utf8");
  const editionIds = [...editionText.matchAll(/^  - org:\s*(\S+)$/gm)].map((m) => m[1]);
  assert.deepEqual(
    editionIds,
    records.map((r) => r.id),
    "data/editions/2026-directory.yaml must match sorted orgs exactly",
  );
  const karmaSeed = JSON.parse(readFileSync(join(root, "data/impact-karma/2026-seed.json"), "utf8"));

  const orgsBundle = {
    edition: "2026-directory",
    kind: "honorees",
    published: "2026-12-24",
    core_register_ui: tracks.core_register_ui,
    disclosure: tracks.keeper.disclosure,
    claim_url: CLAIM_URL,
    orgs: records,
  };

  const regions: Record<string, number> = {};
  const orgTypes: Record<string, number> = {};
  for (const r of records) {
    regions[r.region] = (regions[r.region] ?? 0) + 1;
    orgTypes[r.org_type] = (orgTypes[r.org_type] ?? 0) + 1;
  }

  const statsBundle = {
    edition: "2026-directory",
    org_count: records.length,
    regions,
    org_types: orgTypes,
    claim_url: CLAIM_URL,
  };

  const checkOnly = Boolean(options.check);
  writeOrCheck(join(root, "dist/orgs.json"), `${JSON.stringify(orgsBundle, null, 2)}\n`, checkOnly);
  writeOrCheck(join(root, "dist/stats.json"), `${JSON.stringify(statsBundle, null, 2)}\n`, checkOnly);
  writeOrCheck(join(root, "dist/impact-karma.json"), `${JSON.stringify(karmaSeed, null, 2)}\n`, checkOnly);
  return records.length;
}

export function selfTest(): void {
  assert.equal(normalizedUrlKey("https://sbdc.colorado.gov/boulder/"), "sbdc.colorado.gov/boulder");
  assert.notEqual(
    normalizedUrlKey("https://sbdc.colorado.gov/boulder"),
    normalizedUrlKey("https://sbdc.colorado.gov/denvermetro"),
  );
  assert.throws(() => normalizedUrlKey("http://example.org/"), /HTTPS/);
  assert.throws(() => normalizedUrlKey("https://user:pass@example.org/"), /credentials/);
  assert.throws(() => normalizedUrlKey("https://www.linkedin.com./company/x"), /aggregator/);
  console.log("validate_and_build.ts --self-test passed.");
}

const isEntrypoint = typeof process.argv[1] === "string" && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  const args = new Set(process.argv.slice(2));
  if (args.has("--self-test")) selfTest();
  else console.log(`Validated ${build(ROOT, { check: args.has("--check") })} organizations.`);
}
