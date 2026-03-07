import { API_BASE } from "../config/api";

const TOKEN_KEY = "broadway-auto-admin-token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // ignore
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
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
  return {
    Authorization: `Bearer ${token}`,
    /** Proxy uses this when Authorization is stripped (e.g. by some runtimes). */
    "X-Auth-Token": token,
  };
}

/** Create a new admin user (requires existing admin to be logged in). */
export async function createAdminUser(username: string, password: string): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/auth/admin-users`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ username: username.trim(), password }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) throw new Error(data.message ?? "Failed to create admin user");
  return data as { message: string };
}
