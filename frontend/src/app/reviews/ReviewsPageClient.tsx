"use client";

import Link from "next/link";
import type { GooglePlaceSummaryForUi } from "../../lib/googlePlacesServer";
import {
  GOOGLE_SEARCH_URL,
  GOOGLE_MAPS_URL,
  GOOGLE_MAPS_PLACE_NAME,
  googleMapsEmbedSrc,
} from "../../config/site";

function StarRating({ rating, size = "md" }: { rating: number; size?: "sm" | "md" }) {
  const filled = Math.min(5, Math.max(0, Math.floor(rating + 0.25)));
  const starClass = size === "sm" ? "w-5 h-5" : "w-6 h-6";
  return (
    <span className="inline-flex gap-0.5 text-amber-500 dark:text-amber-400" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          className={`${starClass} ${i <= filled ? "fill-current" : "fill-none stroke-current stroke-1"}`}
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  );
}

function GoogleWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline font-medium text-lg tracking-tight ${className}`} aria-label="Google">
      <span className="text-[#4285F4]">G</span>
      <span className="text-[#EA4335]">o</span>
      <span className="text-[#FBBC05]">o</span>
      <span className="text-[#4285F4]">g</span>
      <span className="text-[#34A853]">l</span>
      <span className="text-[#EA4335]">e</span>
    </span>
  );
}

type Props = {
  summary: GooglePlaceSummaryForUi;
};

export default function ReviewsPageClient({ summary }: Props) {
  const { averageRating, totalReviewCount, reviews, fromLiveGoogle } = summary;
  const showAggregate =
    averageRating != null &&
    totalReviewCount != null &&
    totalReviewCount > 0 &&
    averageRating >= 1 &&
    averageRating <= 5;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-foreground mb-2">Reviews</h1>
      <p className="text-muted mb-6 max-w-2xl">
        Customer ratings and reviews for {GOOGLE_MAPS_PLACE_NAME} are on{" "}
        <GoogleWordmark className="align-middle mx-0.5" /> Maps. Open our listing anytime to read every review or
        leave one of your own.
      </p>

      <section className="mb-10">
        <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
          <div className="rounded-[11px] overflow-hidden bg-card/55 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div>
                <p className="text-sm text-muted mb-2 flex items-center gap-2">
                  <GoogleWordmark />
                  <span className="text-foreground/80">Maps &amp; Search</span>
                </p>
                {showAggregate ? (
                  <div className="flex flex-wrap items-center gap-4">
                    <StarRating rating={averageRating!} />
                    <div>
                      <p className="text-2xl font-semibold text-foreground tabular-nums">
                        {averageRating!.toFixed(1)}{" "}
                        <span className="text-base font-normal text-muted">out of 5</span>
                      </p>
                      <p className="text-sm text-muted">
                        Based on {totalReviewCount!.toLocaleString()} Google reviews
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-foreground">
                    Open our listing on Google Maps to see the current star rating and all reviews.
                  </p>
                )}
              </div>
              <div className="flex flex-col sm:items-end gap-3 shrink-0">
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-toolbar-accent-foreground hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Open in Google Maps
                </a>
                <a
                  href={GOOGLE_SEARCH_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface-hover transition-colors whitespace-nowrap"
                >
                  View on Google Search
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-10">
        <h2 className="text-xl font-semibold text-foreground mb-3">Location on Google Maps</h2>
        <div className="rounded-xl overflow-hidden border border-border bg-card shadow-sm aspect-video max-h-[min(420px,70vh)] w-full">
          <iframe
            title="Broadway Auto on Google Maps"
            src={googleMapsEmbedSrc()}
            className="w-full h-full min-h-[240px] border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
        <p className="text-xs text-muted mt-2">
          Map pinned to {GOOGLE_MAPS_PLACE_NAME}. Same location as <strong>Open in Google Maps</strong> above.
        </p>
      </section>

      {reviews.length > 0 && (
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-foreground mb-1">What people are saying</h2>
          {fromLiveGoogle ? (
            <p className="text-sm text-muted mb-4">Recent public reviews from Google.</p>
          ) : null}
          <ul className="space-y-4">
            {reviews.map((r, i) => (
              <li key={i}>
                <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
                  <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <StarRating rating={r.rating} size="sm" />
                      {r.relativeTime && <span className="text-sm text-muted">{r.relativeTime}</span>}
                    </div>
                    <p className="text-foreground mb-3">{r.text}</p>
                    <p className="text-sm text-muted">— {r.author}{fromLiveGoogle ? " · Google" : ""}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-10 rounded-xl border border-border bg-card/55 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-foreground mb-2">Leave a public review</h2>
        <p className="text-muted text-sm mb-4">
          The best place for a public review that helps other buyers is{" "}
          <GoogleWordmark className="align-middle mx-0.5 text-base" /> Maps—open{" "}
          <strong>Open in Google Maps</strong> above, then choose <strong>Write a review</strong> on our listing.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={GOOGLE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-toolbar-accent-foreground hover:opacity-90"
          >
            Review on Google Maps
          </a>
          <Link
            href="/reviews/leave"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-hover"
          >
            Send private feedback
          </Link>
        </div>
      </section>

      <p className="text-muted text-sm">
        <Link href="/" className="text-primary hover:underline">← Back to home</Link>
      </p>
    </main>
  );
}
