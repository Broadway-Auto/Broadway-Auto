/**
 * Proxy /api/v1/* to the backend and forward all request headers (including
 * Authorization) so auth-required calls (create/update/delete vehicle, upload)
 * work. Config rewrites do not reliably forward the Authorization header.
 */
const BACKEND_ORIGIN =
  process.env.BACKEND_ORIGIN ?? "http://127.0.0.1:5216";

type RouteParams = { params: Promise<{ path: string[] }> };

function buildBackendUrl(path: string[]): string {
  const pathStr = path.join("/");
  const base = BACKEND_ORIGIN.replace(/\/+$/, "");
  return `${base}/api/v1/${pathStr}`;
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

  const url = buildBackendUrl(path);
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
