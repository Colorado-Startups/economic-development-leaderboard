import { DISCLOSURE, handleRpc, type EconDevDirectoryBundle } from "../../mcp/core.ts";

export function handleRequest(request: Request, bundle: EconDevDirectoryBundle): Response {
  const url = new URL(request.url);
  if (url.pathname === "/orgs.json") {
    return Response.json(bundle);
  }
  if (url.pathname === "/stats.json") {
    return Response.json({ org_count: bundle.orgs.length, disclosure: DISCLOSURE, claim_url: bundle.claim_url });
  }
  if (url.pathname === "/") {
    return new Response(`<h1>Colorado Economic Development &amp; SBDC Leaderboard</h1><p>${DISCLOSURE}</p>`, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return new Response("Not found", { status: 404 });
}

export async function handleMcpPost(request: Request, bundle: EconDevDirectoryBundle): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } }, { status: 400 });
  }
  return Response.json(handleRpc(payload, bundle));
}

const EMPTY_BUNDLE: EconDevDirectoryBundle = {
  edition: "2026-directory",
  kind: "honorees",
  published: "2026-12-24",
  core_register_ui: true,
  disclosure: DISCLOSURE,
  claim_url: "https://coloradostartups.org/account/#claims",
  orgs: [],
};

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp" && request.method === "POST") {
      return handleMcpPost(request, EMPTY_BUNDLE);
    }
    return handleRequest(request, EMPTY_BUNDLE);
  },
};
