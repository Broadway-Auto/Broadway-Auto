"use client";

import { useState } from "react";
import Link from "next/link";
import { GOOGLE_MAPS_URL } from "../../../config/site";

const inputClass =
  "w-full rounded-lg border border-border bg-surface text-foreground px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30";

export default function LeaveReviewPage() {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [vehicle, setVehicle] = useState("");
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // No backend yet – just show thank you
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm max-w-xl">
          <div className="rounded-[11px] overflow-hidden bg-card/55 p-6 sm:p-8 text-center">
            <h2 className="text-xl font-semibold text-foreground mb-2">Thank you</h2>
            <p className="text-muted mb-6">
              Your review has been submitted. We appreciate your feedback.
            </p>
            <Link
              href="/reviews"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-toolbar-accent-foreground hover:opacity-90"
            >
              Back to reviews
            </Link>
          </div>
        </div>
        <p className="mt-6 text-sm text-muted">
          <Link href="/" className="text-primary hover:underline">← Back to home</Link>
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-foreground mb-2">Send private feedback</h1>
      <p className="text-muted mb-4">
        This form is for private messages to Broadway Auto. For a public review that appears on Google, use{" "}
        <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
          Google Maps
        </a>
        {" "}and choose <strong>Write a review</strong> on our business listing.
      </p>
      <p className="text-muted mb-8 text-sm">
        Or continue below to send feedback through our site (not published on Google).
      </p>

      <div className="rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm max-w-xl">
        <div className="rounded-[11px] overflow-hidden bg-card/55 p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-soft-accent">Your name</label>
              <input
                type="text"
                className={inputClass}
                placeholder="e.g. Sarah M."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-soft-accent">Rating</label>
              <div className="flex gap-1" role="group" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setRating(i)}
                    onMouseEnter={() => setHoverRating(i)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 rounded focus:outline-none focus:ring-2 focus:ring-primary/50"
                    aria-label={`${i} star${i > 1 ? "s" : ""}`}
                    aria-pressed={rating >= i}
                  >
                    <svg
                      className={`w-8 h-8 transition-colors ${
                        i <= (hoverRating || rating) ? "text-primary fill-primary" : "text-muted fill-none stroke-current stroke-1"
                      }`}
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-muted">Click to select 1–5 stars</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-soft-accent">Vehicle (optional)</label>
              <input
                type="text"
                className={inputClass}
                placeholder="e.g. 2022 Honda Civic"
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-soft-accent">Your review</label>
              <textarea
                className={inputClass + " min-h-28"}
                placeholder="Tell us about your experience..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={rating < 1}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-toolbar-accent-foreground hover:opacity-90 disabled:opacity-50"
              >
                Submit review
              </button>
              <Link
                href="/reviews"
                className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-hover"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>

      <p className="mt-6 text-sm text-muted">
        <Link href="/reviews" className="text-primary hover:underline">← Back to reviews</Link>
      </p>
    </main>
  );
}
