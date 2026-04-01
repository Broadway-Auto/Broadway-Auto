/**
 * Proxy /api/v1/* to the backend and forward all request headers (including
 * Authorization) so auth-required calls (create/update/delete vehicle, upload)
 * work. Config rewrites do not reliably forward the Authorization header.
 * Forwards the incoming URL query string (e.g. ?recordView=true, ?includeArchived=true).
 */
import { getBackendOrigin } from "../../../../lib/server/backendOrigin";

type RouteParams = { params: Promise<{ path: string[] }> };

/** Same host (or www/apex of the same site) as BACKEND_ORIGIN → Worker fetch loops to itself → Cloudflare 1019. */
function workerBackendLoopMessage(request: Request, backendBase: string): string | null {
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (!host) return null;
  let backendHost: string;
  try {
    backendHost = new URL(backendBase).hostname.toLowerCase();
  } catch {
    return null;
  }
  const stripWww = (h: string) => (h.startsWith("www.") ? h.slice(4) : h);
  if (stripWww(host) === stripWww(backendHost)) {
    return (
      `BACKEND_ORIGIN must not use the same hostname as this site (${host}). ` +
      `Set it to your .NET API URL only (e.g. https://api.broadwayautoutah.com from your tunnel), not ${backendHost}.`
    );
  }
  return null;
}

function forwardRequestHeaders(request: Request): Headers {
  const out = new Headers();
  const toForward = [
    "content-type",
    "accept",
    "accept-language",
  ];
  toForward.forEach((name) => {
    const value = request.headers.get(name);
    if (value) out.set(name, value);
  });
  // Authorization is often stripped before it reaches the Route Handler; use X-Auth-Token as fallback.
  const auth = request.headers.get("authorization");
  const xToken = request.headers.get("x-auth-token");
  if (auth) {
    out.set("Authorization", auth);
  } else if (xToken) {
    out.set("Authorization", `Bearer ${xToken}`);
  }
  return out;
}

async function proxy(request: Request, path: string[]): Promise<Response> {
  if (path.length === 0) {
    return new Response(JSON.stringify({ message: "Missing path" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const backendBase = getBackendOrigin();
  const loopMsg = workerBackendLoopMessage(request, backendBase);
  if (loopMsg) {
    return new Response(JSON.stringify({ message: loopMsg }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }

  const pathStr = path.join("/");
  let url = `${backendBase}/api/v1/${pathStr}`;
  try {
    const incoming = new URL(request.url);
    if (incoming.search) url += incoming.search;
  } catch {
    /* invalid request.url — proceed without query */
  }
  const method = request.method;
  const headers = forwardRequestHeaders(request);

  let body: ArrayBuffer | undefined;
  if (["POST", "PUT", "PATCH"].includes(method)) {
    try {
      body = await request.arrayBuffer();
    } catch {
      return new Response(
        JSON.stringify({ message: "Failed to read request body" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body });
  } catch (e) {
    return new Response(
      JSON.stringify({
        message: "Cannot reach the backend. Is it running?",
        detail: String(e),
        url,
        hint: "Run the backend (dotnet run in backend/VehicleInventory). If it runs on another host/port, set BACKEND_ORIGIN in .env (e.g. http://localhost:5216).",
      }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const responseBody = await res.arrayBuffer();
  const responseHeaders = new Headers();
  ["content-type", "content-length", "cache-control"].forEach((name) => {
    const value = res.headers.get(name);
    if (value) responseHeaders.set(name, value);
  });

  return new Response(responseBody, {
    status: res.status,
    statusText: res.statusText,
    headers: responseHeaders,
  });
}

async function handle(request: Request, params: RouteParams["params"]) {
  const { path } = await params;
  const pathArray = Array.isArray(path) ? path : path ? [path] : [];
  return proxy(request, pathArray);
}

export async function GET(request: Request, ctx: RouteParams) {
  return handle(request, ctx.params);
}
export async function POST(request: Request, ctx: RouteParams) {
  return handle(request, ctx.params);
}
export async function PUT(request: Request, ctx: RouteParams) {
  return handle(request, ctx.params);
}
export async function PATCH(request: Request, ctx: RouteParams) {
  return handle(request, ctx.params);
}
export async function DELETE(request: Request, ctx: RouteParams) {
  return handle(request, ctx.params);
}
