"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../components/AuthProvider";
import { createAdminUser } from "../../lib/authApi";

export default function AdminPage() {
  const router = useRouter();
  const { isAdmin, isLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      router.replace("/admin/login?redirect=/admin");
    }
  }, [isAdmin, isLoading, router]);

  async function handleAddAdmin(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await createAdminUser(username.trim(), password);
      setMessage({ type: "success", text: res.message });
      setUsername("");
      setPassword("");
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Failed to create admin." });
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading || !isAdmin) {
    return (
      <main className="p-8 max-w-md mx-auto">
        <p className="text-neutral-500">Loading…</p>
      </main>
    );
  }

  return (
    <main className="p-8 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">Admin</h1>
      <p className="text-neutral-600 dark:text-neutral-400 text-sm mb-8">
        Add another admin user. They can log in from anywhere with their username and password.
      </p>

      <form onSubmit={handleAddAdmin} className="space-y-4 mb-8">
        {message && (
          <div
            className={`rounded-lg px-3 py-2 text-sm ${
              message.type === "success"
                ? "bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200"
                : "bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
            }`}
          >
            {message.text}
          </div>
        )}
        <div>
          <label htmlFor="new-username" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Username
          </label>
          <input
            id="new-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-neutral-900 dark:text-neutral-100"
            required
          />
        </div>
        <div>
          <label htmlFor="new-password" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Password (min 8 characters)
          </label>
          <input
            id="new-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-neutral-900 dark:text-neutral-100"
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2 text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50"
        >
          {submitting ? "Adding…" : "Add admin user"}
        </button>
      </form>

      <p>
        <Link href="/" className="text-sm text-neutral-500 dark:text-neutral-400 hover:underline">
          ← Back to site
        </Link>
      </p>
    </main>
  );
}
