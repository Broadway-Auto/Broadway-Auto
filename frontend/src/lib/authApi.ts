import { API_BASE } from "../config/api";

const TOKEN_KEY = "broadway-auto-admin-token";
const ROLE_KEY = "broadway-auto-admin-role";

/** Clear the session this many ms before JWT exp so we align with server rejection. */
export const JWT_EXPIRY_SKEW_MS = 60_000;

function base64UrlToJson(payload: string): Record<string, unknown> | null {
  try {
    let base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4;
    if (pad) base64 += "=".repeat(4 - pad);
    const json = atob(base64);
    const data = JSON.parse(json) as unknown;
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** UTC ms when the JWT expires, or null if the token is not a valid JWT with an exp claim. */
export function getJwtExpiresAtMs(token: string): number | null {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  const payload = base64UrlToJson(parts[1]);
  if (!payload) return null;
  const exp = payload.exp;
  if (typeof exp !== "number" || !Number.isFinite(exp)) return null;
  return exp * 1000;
}

export function isJwtExpired(token: string, nowMs = Date.now()): boolean {
  const expMs = getJwtExpiresAtMs(token);
  if (expMs === null) return true;
  return nowMs >= expMs - JWT_EXPIRY_SKEW_MS;
}

export type AdminRoleLevel = "Owner" | "Admin";

/** From JWT payload claim `admin_role` (set by API). */
/** Login name from JWT (short `username` claim). */
export function getJwtUsername(token: string | null): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  const payload = base64UrlToJson(parts[1]);
  if (!payload) return null;
  const u = payload.username;
  return typeof u === "string" && u.length > 0 ? u : null;
}

function adminRoleFromValue(v: unknown): AdminRoleLevel | null {
  if (v === "Owner" || v === "Admin") return v;
  if (typeof v === "string") {
    const t = v.trim();
    if (t === "Owner" || t === "Admin") return t;
  }
  return null;
}

/** Reads `admin_role` from the JWT payload (handles alternate claim keys from some JWT handlers). */
export function getJwtAdminRole(token: string | null): AdminRoleLevel | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  const payload = base64UrlToJson(parts[1]);
  if (!payload) return null;
  const direct = adminRoleFromValue(payload.admin_role);
  if (direct) return direct;
  for (const [k, v] of Object.entries(payload)) {
    const kl = k.toLowerCase();
    if (kl === "admin_role" || kl.endsWith("/admin_role")) {
      const r = adminRoleFromValue(v);
      if (r) return r;
    }
  }
  return null;
}

/** Prefer JWT; fall back to role stored at login (covers legacy tokens missing `admin_role` in the payload). */
export function resolveAdminRole(token: string | null): AdminRoleLevel | null {
  const fromJwt = getJwtAdminRole(token);
  if (fromJwt) return fromJwt;
  if (typeof window === "undefined") return null;
  try {
    const s = localStorage.getItem(ROLE_KEY);
    if (s === "Owner" || s === "Admin") return s;
  } catch {
    // ignore
  }
  return null;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(
  token: string,
  options?: { role?: AdminRoleLevel | null }
): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    if (options?.role === "Owner" || options?.role === "Admin") {
      localStorage.setItem(ROLE_KEY, options.role);
    }
  } catch {
    // ignore
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
  } catch {
    // ignore
  }
}

/** Custom event name for auth state sync when token is cleared (e.g. after 401). */
export const AUTH_LOGOUT_EVENT = "broadway-auto-auth-logout";

/** Clear token and notify listeners (e.g. AuthProvider) so UI updates. Call on 401 from API. */
export function clearStoredTokenAndNotify(): void {
  clearStoredToken();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
  }
}

/** Message thrown when API returns 401. Use to detect session expired and redirect to login. */
export const SESSION_EXPIRED_MESSAGE = "Session expired. Please log in again.";

export interface LoginResponse {
  token: string;
  expiresInSeconds: number;
  role?: AdminRoleLevel;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(data.message ?? "Login failed");
  }
  return res.json();
}

/** Call this before any request that requires admin (create, update, delete, upload). */
export function authHeaders(): Record<string, string> {
  const token = getStoredToken();
  if (!token) return {};
  if (isJwtExpired(token)) {
    clearStoredTokenAndNotify();
    return {};
  }
  return {
    Authorization: `Bearer ${token}`,
    /** Proxy uses this when Authorization is stripped (e.g. by some runtimes). */
    "X-Auth-Token": token,
  };
}

/** Create a new admin user (Owners only; API enforces). */
export async function createAdminUser(
  username: string,
  password: string,
  role: AdminRoleLevel = "Admin"
): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/auth/admin-users`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ username: username.trim(), password, role }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) throw new Error(data.message ?? "Failed to create admin user");
  return data as { message: string };
}
