"use client";

import Link from "next/link";

/** Mock review for display until a reviews API exists. */
type Review = {
  id: string;
  author: string;
  date: string;
  rating: number;
  text: string;
  vehicle?: string;
};

const MOCK_REVIEWS: Review[] = [
  {
    id: "1",
    author: "Sarah M.",
    date: "2025-02-15",
    rating: 5,
    text: "Smooth process from start to finish. The team at Broadway Auto was transparent about the vehicle history and pricing. Would definitely recommend.",
    vehicle: "2022 Honda Civic",
  },
  {
    id: "2",
    author: "James K.",
    date: "2025-01-28",
    rating: 5,
    text: "Found exactly what I was looking for. Fair price and no pressure. The inspection report gave me confidence in the purchase.",
  },
  {
    id: "3",
    author: "Alex T.",
    date: "2025-01-10",
    rating: 4,
    text: "Great selection of used vehicles. Only minor issue was a delay in paperwork, but they made it right. Happy with my truck.",
    vehicle: "2020 Ford F-150",
  },
  {
    id: "4",
    author: "Morgan L.",
    date: "2024-12-22",
    rating: 5,
    text: "First time buying from Broadway Auto. The online inventory made it easy to browse, and in-person the car matched the listing. Very professional.",
  },
];

const FEATURES = [
  "Verified customer reviews from real purchases",
  "Star ratings and written feedback",
  "Filter by vehicle or date",
  "Transparent dealer response to reviews",
];

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5 text-primary" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          className={`w-5 h-5 ${i <= rating ? "fill-current" : "fill-none stroke-current stroke-1"}`}
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  );
}

export default function ReviewsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-foreground mb-2">Reviews</h1>
      <p className="text-muted mb-4">
        What our customers say about Broadway Auto.
      </p>
      <Link
        href="/reviews/leave"
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-toolbar-accent-foreground hover:opacity-90 transition-opacity"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        Leave a review
      </Link>
      <p className="text-muted mb-10 mt-2" />

      {/* Features */}
      <section className="mb-12">
        <h2 className="text-xl font-semibold text-foreground mb-4">Review features</h2>
        <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
          <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6">
            <ul className="list-disc list-inside space-y-2 text-muted">
              {FEATURES.map((f, i) => (
                <li key={i} className="text-foreground/90">{f}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Reviews list */}
      <section>
        <h2 className="text-xl font-semibold text-foreground mb-4">Customer reviews</h2>
        <ul className="space-y-4">
          {MOCK_REVIEWS.map((r) => (
            <li key={r.id}>
              <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm">
                <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <StarRating rating={r.rating} />
                    <span className="text-sm text-muted">{r.date}</span>
                  </div>
                  {r.vehicle && (
                    <p className="text-sm text-soft-accent font-medium mb-1">{r.vehicle}</p>
                  )}
                  <p className="text-foreground mb-3">{r.text}</p>
                  <p className="text-sm text-muted">— {r.author}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-muted text-sm">
        <Link href="/" className="text-primary hover:underline">← Back to home</Link>
      </p>
    </main>
  );
}
