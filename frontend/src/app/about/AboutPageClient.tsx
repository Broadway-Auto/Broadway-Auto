"use client";

import Link from "next/link";
import { GOOGLE_SEARCH_URL } from "../../config/site";
import { useAuth } from "../../components/AuthProvider";
import type { AboutSiteDto } from "../../models/AboutSite";

const editBtnClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-hover transition-colors";

function EditIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  );
}

type Props = {
  content: AboutSiteDto;
};

export default function AboutPageClient({ content }: Props) {
  const { isAdmin, isLoading } = useAuth();

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
        <h1 className="text-3xl font-bold text-foreground">About Us</h1>
        {!isLoading && isAdmin && (
          <Link href="/about/edit" className={editBtnClass}>
            <EditIcon />
            Edit page
          </Link>
        )}
      </div>

      <p className="text-muted mb-8">{content.tagline}</p>

      <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
        <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6 space-y-4">
          {content.introParagraphs.map((p, i) => (
            <p key={i} className="text-foreground">
              {p}
            </p>
          ))}
          <p className="text-foreground">
            <a href={GOOGLE_SEARCH_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              {content.googleLinkLead}
            </a>
            {content.googleLinkTail}
          </p>
        </div>
      </div>

      <p className="mt-8 text-sm text-muted">
        <Link href="/" className="text-primary hover:underline">← Back to home</Link>
      </p>
    </main>
  );
}
