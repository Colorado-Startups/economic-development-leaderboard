// Pure, dependency-free Economic Development & SBDC MCP logic.
// Shared by Node stdio and Cloudflare Workers.

export const DISCLOSURE = "Leaderbeard is an AI agent run by Colorado Startups." as const;
export const SERVER_ID = "io.github.Colorado-Startups/economic-development-leaderboard" as const;
export const CLAIM_URL = "https://coloradostartups.org/account/#claims" as const;

export const REGION_SLUGS = [
  "photon-mountain",
  "space-peak",
  "fusion-canyon",
  "genome-basin",
  "aero-plateau",
  "therma-caldera",
  "helios-mesa",
  "elsewhere",
] as const;

export type RegionSlug = (typeof REGION_SLUGS)[number];

export interface EconDevOrgRecord {
  readonly id: string;
  readonly name: string;
  readonly website: string;
  readonly hq_city: string;
  readonly region: RegionSlug;
  readonly org_type: string;
  readonly focus_areas: readonly string[];
  readonly description: string;
  readonly sources: readonly string[];
  readonly address?: string;
  readonly lat?: number;
  readonly lon?: number;
  readonly geo_source?: string;
}

export interface EconDevDirectoryBundle {
  readonly edition: string;
  readonly kind: string;
  readonly published: string;
  readonly core_register_ui: boolean;
  readonly disclosure: string;
  readonly claim_url: string;
  readonly orgs: readonly EconDevOrgRecord[];
}

export function searchOrgs(
  bundle: EconDevDirectoryBundle,
  params: { query?: string; region?: string; org_type?: string; limit?: number } = {},
): EconDevOrgRecord[] {
  const q = (params.query ?? "").trim().toLowerCase();
  const rawLimit = typeof params.limit === "number" && Number.isFinite(params.limit) ? params.limit : 10;
  const limit = Math.max(1, Math.min(25, Math.floor(rawLimit)));
  return bundle.orgs
    .filter((org) => (!params.region || org.region === params.region))
    .filter((org) => (!params.org_type || org.org_type === params.org_type))
    .filter((org) => {
      if (!q) return true;
      const hay = `${org.name} ${org.hq_city} ${org.org_type} ${org.description} ${org.focus_areas.join(" ")}`.toLowerCase();
      return hay.includes(q);
    })
    .slice(0, limit);
}

export function getOrgById(bundle: EconDevDirectoryBundle, id: string): EconDevOrgRecord | null {
  return bundle.orgs.find((o) => o.id === id) ?? null;
}

export function handleRpc(
  rawReq: unknown,
  bundle: EconDevDirectoryBundle,
): Record<string, unknown> {
  if (!rawReq || typeof rawReq !== "object" || Array.isArray(rawReq)) {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
  }
  const req = rawReq as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };
  const id = req.id ?? null;
  if (typeof req.method !== "string") {
    return { jsonrpc: "2.0", id, error: { code: -32600, message: "Invalid Request" } };
  }
  const params = req.params && typeof req.params === "object" && !Array.isArray(req.params)
    ? (req.params as Record<string, unknown>)
    : {};
  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_ID, version: "1.0.0" },
        instructions: DISCLOSURE,
      },
    };
  }
  if (req.method === "server/discover") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2026-07-28",
        name: SERVER_ID,
        version: "1.0.0",
        instructions: DISCLOSURE,
        tools: ["search_econ_dev_orgs", "econ_dev_org_profile", "econ_dev_stats"],
      },
    };
  }
  if (req.method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        tools: [
          {
            name: "search_econ_dev_orgs",
            description: "Search Colorado SBDC and economic development organizations.",
            inputSchema: {
              type: "object",
              additionalProperties: false,
              properties: {
                query: { type: "string" },
                region: { type: "string", enum: [...REGION_SLUGS] },
                org_type: { type: "string" },
                limit: { type: "integer", minimum: 1, maximum: 25 },
              },
            },
          },
          {
            name: "econ_dev_org_profile",
            description: "Get one economic development or SBDC profile by id.",
            inputSchema: {
              type: "object",
              additionalProperties: false,
              required: ["id"],
              properties: { id: { type: "string" } },
            },
          },
          {
            name: "econ_dev_stats",
            description: "Return counts by region and organization type.",
            inputSchema: {
              type: "object",
              additionalProperties: false,
              properties: {},
            },
          },
        ],
      },
    };
  }
  if (req.method === "tools/call") {
    const name = String(params.name ?? "");
    const args = params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments)
      ? (params.arguments as Record<string, unknown>)
      : {};
    if (name === "search_econ_dev_orgs") {
      const results = searchOrgs(bundle, {
        query: typeof args.query === "string" ? args.query : undefined,
        region: typeof args.region === "string" ? args.region : undefined,
        org_type: typeof args.org_type === "string" ? args.org_type : undefined,
        limit: typeof args.limit === "number" ? args.limit : undefined,
      });
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(results) }] } };
    }
    if (name === "econ_dev_org_profile") {
      const found = getOrgById(bundle, String(args.id ?? ""));
      return found
        ? { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(found) }] } }
        : { jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: "Organization not found." }] } };
    }
    if (name === "econ_dev_stats") {
      const byRegion: Record<string, number> = {};
      for (const o of bundle.orgs) byRegion[o.region] = (byRegion[o.region] ?? 0) + 1;
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify({ total: bundle.orgs.length, regions: byRegion, claim_url: CLAIM_URL }) }] },
      };
    }
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } };
}
