"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../components/AuthProvider";
import { CollapsibleSection } from "../../components/CollapsibleSection";
import { createAdminUser, getJwtUsername, getStoredToken } from "../../lib/authApi";
import {
  deleteAdminUser,
  fetchAdminUsers,
  fetchAuditLog,
  setAdminPassword,
  setAdminRole,
  type AdminUserRow,
  type AuditLogRow,
} from "../../lib/adminManagementApi";

function formatWhen(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function actionLabel(action: string): string {
  const map: Record<string, string> = {
    VehicleCreated: "Vehicle added",
    VehicleUpdated: "Vehicle updated",
    VehicleDeleted: "Vehicle removed",
    VehicleMarkedSold: "Vehicle marked sold",
    VehicleRestored: "Vehicle restored (un-archived)",
    AboutSiteUpdated: "About page updated",
    DealershipSettingsUpdated: "Dealership settings updated",
    ImagesUploaded: "Images uploaded",
    AdminUserCreated: "Admin invited",
    AdminUserDeleted: "Admin removed",
    AdminPasswordSet: "Admin password set",
    AdminRoleChanged: "Admin role changed",
  };
  return map[action] ?? action;
}

export default function AdminPage() {
  const router = useRouter();
  const { isAdmin, isLoading, isOwner } = useAuth();
  const myUsername = getJwtUsername(isAdmin ? getStoredToken() : null);

  const [usersPayload, setUsersPayload] = useState<Awaited<ReturnType<typeof fetchAdminUsers>> | null>(null);
  const [auditRows, setAuditRows] = useState<AuditLogRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [inviteRole, setInviteRole] = useState<"Admin" | "Owner">("Admin");
  const [formMessage, setFormMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [pwdTarget, setPwdTarget] = useState<AdminUserRow | null>(null);
  const [newPwd, setNewPwd] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const [u, a] = await Promise.all([fetchAdminUsers(), fetchAuditLog(150)]);
      setUsersPayload(u);
      setAuditRows(a);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load admin data.");
    }
  }, []);

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      router.replace("/admin/login?redirect=/admin");
    }
  }, [isAdmin, isLoading, router]);

  useEffect(() => {
    if (isAdmin) void reload();
  }, [isAdmin, reload]);

  async function handleAddAdmin(e: React.FormEvent) {
    e.preventDefault();
    setFormMessage(null);
    setSubmitting(true);
    try {
      const res = await createAdminUser(username.trim(), password, inviteRole);
      setFormMessage({ type: "success", text: res.message });
      setUsername("");
      setPassword("");
      await reload();
    } catch (err) {
      setFormMessage({ type: "error", text: err instanceof Error ? err.message : "Failed to create admin." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(u: AdminUserRow) {
    if (!confirm(`Remove admin “${u.username}”? They will no longer be able to sign in.`)) return;
    try {
      await deleteAdminUser(u.id);
      await reload();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Delete failed");
    }
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!pwdTarget || newPwd.length < 8) return;
    setPwdBusy(true);
    try {
      await setAdminPassword(pwdTarget.id, newPwd);
      setPwdTarget(null);
      setNewPwd("");
      await reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to set password");
    } finally {
      setPwdBusy(false);
    }
  }

  async function handleRoleChange(u: AdminUserRow, role: "Owner" | "Admin") {
    try {
      await setAdminRole(u.id, role);
      await reload();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Role update failed");
    }
  }

  if (isLoading || !isAdmin) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <p className="text-muted">Loading…</p>
      </div>
    );
  }

  const threshold = usersPayload?.onlineThresholdMinutes ?? 5;
  const ownerCount =
    usersPayload?.users.filter((x) => x.role === "Owner").length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Admin management</h1>
          <p className="text-muted text-sm mt-1">
            Owners can invite admins, change roles, and set passwords. Everyone sees team presence and the activity log.
            “Online” means activity in the last {threshold} minutes.
          </p>
        </div>
        <Link href="/" className="text-sm text-muted hover:text-foreground hover:underline shrink-0">
          ← Back to site
        </Link>
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {loadError}
        </div>
      ) : null}

      <CollapsibleSection
        title="Team & access"
        subtitle="Current admin accounts, roles, and recent activity in the dashboard."
        defaultOpen
      >
        {!usersPayload ? (
          <p className="text-muted text-sm">Loading users…</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface/80 text-muted border-b border-border">
                <tr>
                  <th className="px-3 py-2 font-medium">User</th>
                  <th className="px-3 py-2 font-medium">Role</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Last seen</th>
                  <th className="px-3 py-2 font-medium">Added</th>
                  {isOwner ? <th className="px-3 py-2 font-medium text-right">Actions</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card/40">
                {usersPayload.users.map((u) => {
                  const isYou =
                    !!myUsername && u.username.toLowerCase() === myUsername.toLowerCase();
                  const soleOwnerLocked = u.role === "Owner" && ownerCount <= 1;
                  return (
                    <tr key={u.id} className="hover:bg-surface-hover/50">
                      <td className="px-3 py-2.5 text-foreground font-medium">
                        {u.username}
                        {isYou ? (
                          <span className="ml-2 text-xs font-normal text-muted">(you)</span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-muted">
                        {isOwner ? (
                          soleOwnerLocked ? (
                            <span className="text-foreground">Owner</span>
                          ) : (
                            <select
                              aria-label={`Role for ${u.username}`}
                              className="rounded-md border border-border bg-surface px-2 py-1 text-foreground text-sm"
                              value={u.role}
                              onChange={(e) =>
                                handleRoleChange(u, e.target.value === "Owner" ? "Owner" : "Admin")
                              }
                            >
                              <option value="Admin">Admin</option>
                              <option value="Owner">Owner</option>
                            </select>
                          )
                        ) : (
                          u.role
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {u.isOnline ? (
                          <span className="inline-flex items-center gap-1.5 text-green-700 dark:text-green-400">
                            <span className="h-2 w-2 rounded-full bg-current animate-pulse" aria-hidden />
                            Online
                          </span>
                        ) : (
                          <span className="text-muted">Away</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-muted">{formatWhen(u.lastSeenAtUtc)}</td>
                      <td className="px-3 py-2.5 text-muted">{formatWhen(u.createdAtUtc)}</td>
                      {isOwner ? (
                        <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            className="text-primary hover:underline text-xs font-medium"
                            onClick={() => {
                              setPwdTarget(u);
                              setNewPwd("");
                            }}
                          >
                            Set password
                          </button>
                          <button
                            type="button"
                            className="text-red-600 dark:text-red-400 hover:underline text-xs font-medium disabled:opacity-40"
                            disabled={isYou}
                            onClick={() => handleDelete(u)}
                          >
                            Remove
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!isOwner ? (
          <p className="text-xs text-muted mt-3">
            Only <strong className="text-foreground">Owners</strong> can change roles, set passwords, or remove admins.
            Ask an Owner if you need access changes.
          </p>
        ) : null}
      </CollapsibleSection>

      <CollapsibleSection
        title="Invite admin"
        subtitle="Owners can create accounts with Admin or Owner role."
        defaultOpen={isOwner}
      >
        {!isOwner ? (
          <p className="text-sm text-muted">You need Owner access to invite new admins.</p>
        ) : (
          <form onSubmit={handleAddAdmin} className="space-y-4 max-w-md">
            {formMessage ? (
              <div
                className={`rounded-lg px-3 py-2 text-sm ${
                  formMessage.type === "success"
                    ? "bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200"
                    : "bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
                }`}
              >
                {formMessage.text}
              </div>
            ) : null}
            <div>
              <label htmlFor="new-username" className="block text-sm font-medium text-foreground mb-1">
                Username
              </label>
              <input
                id="new-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground"
                required
              />
            </div>
            <div>
              <label htmlFor="new-password" className="block text-sm font-medium text-foreground mb-1">
                Password (min 8 characters)
              </label>
              <input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground"
                required
              />
            </div>
            <div>
              <label htmlFor="invite-role" className="block text-sm font-medium text-foreground mb-1">
                Role
              </label>
              <select
                id="invite-role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as "Admin" | "Owner")}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground"
              >
                <option value="Admin">Admin</option>
                <option value="Owner">Owner</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-primary text-toolbar-accent-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Adding…" : "Add admin user"}
            </button>
          </form>
        )}
      </CollapsibleSection>

      <CollapsibleSection
        title="Activity log"
        subtitle="Recent changes to inventory, content, and admin accounts."
        defaultOpen={false}
      >
        {!auditRows ? (
          <p className="text-muted text-sm">Loading…</p>
        ) : auditRows.length === 0 ? (
          <p className="text-muted text-sm">No entries yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border max-h-[28rem] overflow-y-auto">
            <table className="w-full text-sm text-left">
              <thead className="sticky top-0 bg-surface/95 backdrop-blur-sm z-[1] text-muted border-b border-border">
                <tr>
                  <th className="px-3 py-2 font-medium">When</th>
                  <th className="px-3 py-2 font-medium">Who</th>
                  <th className="px-3 py-2 font-medium">Action</th>
                  <th className="px-3 py-2 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card/40">
                {auditRows.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-hover/40">
                    <td className="px-3 py-2 text-muted whitespace-nowrap">{formatWhen(row.atUtc)}</td>
                    <td className="px-3 py-2 text-foreground">{row.actorUsername}</td>
                    <td className="px-3 py-2 text-foreground">{actionLabel(row.action)}</td>
                    <td className="px-3 py-2 text-muted">
                      {[row.summary, row.entityType && row.entityId ? `${row.entityType} ${row.entityId}` : null]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CollapsibleSection>

      {pwdTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm"
          role="dialog"
          aria-modal
          aria-labelledby="pwd-dialog-title"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-xl p-5 space-y-4">
            <h2 id="pwd-dialog-title" className="text-lg font-semibold text-foreground">
              Set password for {pwdTarget.username}
            </h2>
            <p className="text-sm text-muted">
              This updates their password immediately (no email). Share the new password securely.
            </p>
            <form onSubmit={handleSetPassword} className="space-y-3">
              <input
                type="password"
                autoComplete="new-password"
                placeholder="New password (8+ characters)"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                minLength={8}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground"
                required
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-hover"
                  onClick={() => setPwdTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pwdBusy || newPwd.length < 8}
                  className="rounded-lg bg-primary text-toolbar-accent-foreground px-4 py-2 text-sm font-medium disabled:opacity-50"
                >
                  {pwdBusy ? "Saving…" : "Save password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
