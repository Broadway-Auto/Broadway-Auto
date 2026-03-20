"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../components/AuthProvider";
import { getAboutSite, updateAboutSite, getDefaultAboutSite } from "../../../lib/siteContentApi";
import { SESSION_EXPIRED_MESSAGE } from "../../../lib/authApi";
import type { AboutSiteDto } from "../../../models/AboutSite";

const inputClass =
  "w-full rounded-lg border border-border bg-surface text-foreground px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30";
const labelClass = "block text-sm font-medium text-soft-accent mb-1";

export default function AboutEditPage() {
  const router = useRouter();
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tagline, setTagline] = useState("");
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [googleLead, setGoogleLead] = useState("");
  const [googleTail, setGoogleTail] = useState("");

  const applyDto = useCallback((d: AboutSiteDto) => {
    setTagline(d.tagline);
    setP1(d.introParagraphs[0] ?? "");
    setP2(d.introParagraphs.slice(1).join("\n\n"));
    setGoogleLead(d.googleLinkLead);
    setGoogleTail(d.googleLinkTail);
  }, []);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace("/admin/login?redirect=/about/edit");
    }
  }, [isAdmin, authLoading, router]);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const d = await getAboutSite();
        if (!cancelled) applyDto(d);
      } catch {
        if (!cancelled) applyDto(getDefaultAboutSite());
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAdmin, applyDto]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const rest = p2
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const introParagraphs = [p1.trim(), ...rest].filter(Boolean);
    if (introParagraphs.length === 0) {
      setError("At least one intro paragraph is required.");
      return;
    }
    setSaving(true);
    try {
      await updateAboutSite({
        tagline: tagline.trim() || getDefaultAboutSite().tagline,
        introParagraphs,
        googleLinkLead: googleLead.trim() || getDefaultAboutSite().googleLinkLead,
        googleLinkTail: googleTail || getDefaultAboutSite().googleLinkTail,
      });
      router.push("/about");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save";
      setError(msg);
      if (msg === SESSION_EXPIRED_MESSAGE) {
        router.replace("/admin/login?redirect=/about/edit");
      }
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || (!isAdmin && !authLoading)) {
    return (
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
          <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6">
            <p className="text-muted">Loading…</p>
          </div>
        </div>
      </main>
    );
  }

  if (!isAdmin) return null;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-bold text-foreground">Edit About Us</h1>
        <Link href="/about" className="text-sm text-muted hover:text-foreground hover:underline">
          ← Cancel
        </Link>
      </div>

      <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
        <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6">
          {loading ? (
            <p className="text-muted">Loading content…</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50/80 dark:bg-red-950/40 text-red-800 dark:text-red-200 px-4 py-3 text-sm">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="about-tagline" className={labelClass}>
                  Headline (subtitle under “About Us”)
                </label>
                <input
                  id="about-tagline"
                  className={inputClass}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  maxLength={500}
                />
              </div>

              <div className="space-y-4">
                <label htmlFor="about-p1" className={labelClass}>
                  First paragraph
                </label>
                <textarea
                  id="about-p1"
                  className={`${inputClass} min-h-[100px]`}
                  value={p1}
                  onChange={(e) => setP1(e.target.value)}
                  rows={4}
                />
                <label htmlFor="about-p2" className={labelClass}>
                  More paragraphs (second and beyond)
                </label>
                <p className="text-xs text-muted mb-1">Separate extra paragraphs with a blank line.</p>
                <textarea
                  id="about-p2"
                  className={`${inputClass} min-h-[100px]`}
                  value={p2}
                  onChange={(e) => setP2(e.target.value)}
                  rows={6}
                />
              </div>

              <div className="pt-4 border-t border-border space-y-3">
                <p className="text-sm text-muted">
                  The link still opens your Google listing. Adjust the visible link wording and the sentence after it.
                </p>
                <div>
                  <label htmlFor="about-google-lead" className={labelClass}>
                    Link text (before Google Search)
                  </label>
                  <input
                    id="about-google-lead"
                    className={inputClass}
                    value={googleLead}
                    onChange={(e) => setGoogleLead(e.target.value)}
                    maxLength={200}
                  />
                </div>
                <div>
                  <label htmlFor="about-google-tail" className={labelClass}>
                    Text after the link
                  </label>
                  <input
                    id="about-google-tail"
                    className={inputClass}
                    value={googleTail}
                    onChange={(e) => setGoogleTail(e.target.value)}
                    maxLength={500}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-toolbar-accent-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
                <Link
                  href="/about"
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-hover"
                >
                  Cancel
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
