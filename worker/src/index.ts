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
  const payload = (await request.json()) as Record<string, unknown>;
  return Response.json(handleRpc(payload, bundle));
}
