import { API_BASE } from "../config/api";
import {
  authHeaders,
  clearStoredTokenAndNotify,
  SESSION_EXPIRED_MESSAGE,
  type AdminRoleLevel,
} from "./authApi";

async function parseError(res: Response): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  return data.message ?? `Request failed (${res.status})`;
}

export type AdminUserRow = {
  id: string;
  username: string;
  role: string;
  createdAtUtc: string;
  lastSeenAtUtc: string | null;
  isOnline: boolean;
};

export type AdminUsersPayload = {
  users: AdminUserRow[];
  onlineThresholdMinutes: number;
};

export async function fetchAdminUsers(): Promise<AdminUsersPayload> {
  const res = await fetch(`${API_BASE}/administration/users`, {
    headers: { ...authHeaders() },
    cache: "no-store",
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export type AuditLogRow = {
  id: string;
  atUtc: string;
  actorUsername: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  summary: string | null;
};

export async function fetchAuditLog(take = 150): Promise<AuditLogRow[]> {
  const res = await fetch(`${API_BASE}/administration/audit-log?take=${take}`, {
    headers: { ...authHeaders() },
    cache: "no-store",
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function deleteAdminUser(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/administration/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (!res.ok) throw new Error(await parseError(res));
}

export async function setAdminPassword(id: string, newPassword: string): Promise<void> {
  const res = await fetch(`${API_BASE}/administration/users/${encodeURIComponent(id)}/password`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ newPassword }),
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (!res.ok) throw new Error(await parseError(res));
}

export async function setAdminRole(id: string, role: AdminRoleLevel): Promise<void> {
  const res = await fetch(`${API_BASE}/administration/users/${encodeURIComponent(id)}/role`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ role }),
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (!res.ok) throw new Error(await parseError(res));
}
