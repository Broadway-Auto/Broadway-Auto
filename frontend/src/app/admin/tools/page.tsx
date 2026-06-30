"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../../components/AuthProvider";
import {
  getDealershipSettings,
  getDefaultDealershipSettings,
  updateDealershipSettings,
} from "../../../lib/siteSettingsApi";
import { SESSION_EXPIRED_MESSAGE } from "../../../lib/authApi";

const inputClass =
  "w-full rounded-lg border border-border bg-surface text-foreground px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30";
const labelClass = "block text-sm font-medium text-soft-accent mb-1";

function formatCurrencyInput(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function parseCurrencyInput(value: string): number | null {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

export default function AdminToolsPage() {
  const router = useRouter();
  const { isAdmin, isLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [documentationFee, setDocumentationFee] = useState(
    getDefaultDealershipSettings().documentationFee
  );
  const [feeInput, setFeeInput] = useState(
    formatCurrencyInput(getDefaultDealershipSettings().documentationFee)
  );

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      router.replace("/admin/login?redirect=/admin/tools");
    }
  }, [isAdmin, isLoading, router]);

  useEffect(() => {
    if (isLoading || !isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const settings = await getDealershipSettings();
        if (!cancelled) {
          setDocumentationFee(settings.documentationFee);
          setFeeInput(formatCurrencyInput(settings.documentationFee));
        }
      } catch {
        if (!cancelled) {
          const defaults = getDefaultDealershipSettings();
          setDocumentationFee(defaults.documentationFee);
          setFeeInput(formatCurrencyInput(defaults.documentationFee));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoading, isAdmin]);

  function handleFeeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const parsed = parseCurrencyInput(e.target.value);
    if (parsed === null) return;
    setDocumentationFee(parsed);
    setFeeInput(formatCurrencyInput(parsed));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (documentationFee < 0) {
      setError("Documentation fee cannot be negative.");
      return;
    }
    setSaving(true);
    try {
      const saved = await updateDealershipSettings({ documentationFee });
      setDocumentationFee(saved.documentationFee);
      setFeeInput(formatCurrencyInput(saved.documentationFee));
      setSuccess("Settings saved. The documentation fee is now shown on all vehicle listings.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save settings.";
      if (message === SESSION_EXPIRED_MESSAGE) {
        router.replace("/admin/login?redirect=/admin/tools");
        return;
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !isAdmin) {
    return (
      <main className="p-8 max-w-md mx-auto">
        <p className="text-muted">Loading…</p>
      </main>
    );
  }

  return (
    <main className="p-8 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-2">Tools & settings</h1>
      <p className="text-muted text-sm mb-8">
        Configure site-wide dealership settings used on public vehicle listings.
      </p>

      <section className="rounded-xl border border-border bg-card p-6 mb-8">
        <h2 className="text-lg font-semibold text-foreground mb-1">Pricing disclosure</h2>
        <p className="text-sm text-muted mb-5">
          The documentation fee appears beneath the listed price on every vehicle card and detail page.
          Adjust it here when your fee changes.
        </p>

        {loading ? (
          <p className="text-muted text-sm">Loading settings…</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="documentation-fee" className={labelClass}>
                Documentation fee
              </label>
              <input
                id="documentation-fee"
                type="text"
                inputMode="numeric"
                className={inputClass}
                value={feeInput}
                onChange={handleFeeChange}
                aria-describedby="documentation-fee-help"
              />
              <p id="documentation-fee-help" className="mt-1.5 text-xs text-muted">
                Shown as &ldquo;+ {formatCurrencyInput(documentationFee)} documentation fee&rdquo; below each listed price.
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}
            {success && (
              <p className="text-sm text-green-700 dark:text-green-400" role="status">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save settings"}
            </button>
          </form>
        )}
      </section>

      <Link href="/" className="text-sm text-muted hover:underline">
        ← Back to site
      </Link>
    </main>
  );
}
