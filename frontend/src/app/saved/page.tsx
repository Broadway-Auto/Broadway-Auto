"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { VehicleDto } from "../../models/Vehicle";
import {
  getVehicles,
  prefetchVehicle,
  VEHICLE_SAVE_COUNT_EVENT,
  VEHICLE_VIEW_COUNT_EVENT,
  type VehicleSaveCountDetail,
  type VehicleViewCountDetail,
} from "../../lib/vehicleApi";
import { toSameOriginImageUrl } from "../../lib/imageUrl";
import { useFavorites } from "../../components/FavoritesProvider";
import { useAuth } from "../../components/AuthProvider";

const listVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const } },
};

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

function formatViewCountLabel(v: VehicleDto): string {
  const views = v.viewCount ?? 0;
  return `${views.toLocaleString()} view${views === 1 ? "" : "s"}`;
}

function formatSaveCountLabel(v: VehicleDto): string {
  const saves = v.saveCount ?? 0;
  return `${saves.toLocaleString()} ${saves === 1 ? "person" : "people"} saved`;
}

export default function SavedPage() {
  const { isAdmin } = useAuth();
  const { favoriteIds, removeFavorite } = useFavorites();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 2000);
  }, []);

  async function handleShare(e: React.MouseEvent, v: VehicleDto) {
    e.preventDefault();
    e.stopPropagation();
    const url = typeof window !== "undefined" ? `${window.location.origin}/vehicle/${v.id}` : "";
    const title = `${v.year} ${v.make} ${v.model}`;
    const text = `Check out this vehicle: ${title}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url, text });
        showToast("Shared!");
      } catch (err) {
        if ((err as Error).name !== "AbortError") showToast("Could not share");
      }
    } else {
      try {
        await navigator.clipboard?.writeText(url);
        showToast("Link copied!");
      } catch {
        showToast("Could not copy link");
      }
    }
  }

  useEffect(() => {
    setIsLoading(true);
    getVehicles()
      .then((data) => {
        setVehicles(data);
        setIsLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load vehicles");
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    const onSaveCount = (e: Event) => {
      const d = (e as CustomEvent<VehicleSaveCountDetail>).detail;
      if (!d?.vehicleId) return;
      setVehicles((prev) =>
        prev.map((x) => (x.id === d.vehicleId ? { ...x, saveCount: d.saveCount } : x))
      );
    };
    const onViewCount = (e: Event) => {
      const d = (e as CustomEvent<VehicleViewCountDetail>).detail;
      if (!d?.vehicleId) return;
      setVehicles((prev) =>
        prev.map((x) => (x.id === d.vehicleId ? { ...x, viewCount: d.viewCount } : x))
      );
    };
    window.addEventListener(VEHICLE_SAVE_COUNT_EVENT, onSaveCount);
    window.addEventListener(VEHICLE_VIEW_COUNT_EVENT, onViewCount);
    return () => {
      window.removeEventListener(VEHICLE_SAVE_COUNT_EVENT, onSaveCount);
      window.removeEventListener(VEHICLE_VIEW_COUNT_EVENT, onViewCount);
    };
  }, []);

  const savedVehicles = favoriteIds
    .map((id) => vehicles.find((v) => v.id === id))
    .filter((v): v is VehicleDto => v != null);

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground">Saved vehicles</h1>
        <Link
          href="/"
          className="text-sm text-muted hover:text-foreground transition-colors"
        >
          ← Back to inventory
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {!error && favoriteIds.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="text-muted mb-4">You haven&apos;t saved any vehicles yet.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-primary text-toolbar-accent-foreground px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Browse inventory
          </Link>
        </div>
      )}

      {!error && favoriteIds.length > 0 && vehicles.length === 0 && (
        <p className={`text-muted ${isLoading ? "animate-pulse" : ""}`}>Loading your saved vehicles…</p>
      )}

      {!error && favoriteIds.length > 0 && vehicles.length > 0 && savedVehicles.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="text-muted">None of your saved vehicles are in the inventory anymore.</p>
          <Link href="/" className="mt-4 inline-block text-primary hover:underline text-sm">Browse inventory</Link>
        </div>
      )}

      {!error && savedVehicles.length > 0 && (
        <>
          <p className="mb-4 text-sm text-muted">
            {savedVehicles.length} saved vehicle{savedVehicles.length !== 1 ? "s" : ""}
          </p>
          <motion.ul
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            variants={listVariants}
            initial="hidden"
            animate="show"
            key={`saved-${savedVehicles.map((v) => v.id).join("-")}`}
          >
            {savedVehicles.map((v) => (
              <motion.li key={v.id} variants={cardVariants} className="min-h-0 flex">
                <div className="w-full rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm hover:shadow-lg hover:scale-[1.02] transition-all duration-200 ease-out">
                  <div className="flex flex-col w-full h-full rounded-[11px] bg-card/55 overflow-hidden">
                  <Link
                    href={`/vehicle/${v.id}`}
                    onMouseEnter={() => prefetchVehicle(v.id)}
                    className="flex flex-col flex-1 p-5 hover:bg-surface-hover/50 transition-colors"
                  >
                    <div className="w-full flex-shrink-0 mb-4 rounded-lg bg-surface overflow-hidden relative" style={{ paddingBottom: "100%" }}>
                      <div className="absolute inset-0">
                        {v.imageUrls?.[0] ? (
                          failedImageUrls.has(v.imageUrls[0]) ? (
                            <span className="flex items-center justify-center w-full h-full text-muted text-sm">No image</span>
                          ) : (
                            <img
                              src={toSameOriginImageUrl(v.imageUrls[0])}
                              alt={`${v.year} ${v.make} ${v.model}`}
                              className="w-full h-full object-cover object-center block"
                              loading="lazy"
                              decoding="async"
                              onError={() => setFailedImageUrls((prev) => new Set(prev).add(v.imageUrls![0]))}
                            />
                          )
                        ) : (
                          <span className="flex items-center justify-center w-full h-full text-muted text-sm">No image</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col flex-1 min-h-0">
                      <h2 className="font-semibold text-foreground text-lg line-clamp-2">
                        {v.year} {v.make} {v.model}
                      </h2>
                      <p className="mt-1 text-primary text-sm line-clamp-1">
                        {[v.transmission, v.fuelType, v.drive].filter(Boolean).join(" · ") || "—"}
                      </p>
                      <div className="mt-auto pt-3 flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-foreground">{formatPrice(v.price)}</span>
                        <span className="text-electric-cyan">{formatMileage(v.mileage)}</span>
                      </div>
                    </div>
                  </Link>
                  <div className="h-px bg-gradient-to-r from-neon-pink to-electric-cyan" aria-hidden />
                  <div className="px-4 py-2 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <button
                        type="button"
                        onClick={(e) => handleShare(e, v)}
                        className="inline-flex items-center gap-1.5 text-sm text-electric-cyan hover:opacity-80 transition-colors shrink-0"
                        aria-label="Share this listing"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                        </svg>
                        Share
                      </button>
                      <span
                        className="text-xs text-muted tabular-nums whitespace-nowrap"
                        aria-label={
                          isAdmin
                            ? `${formatViewCountLabel(v)}, ${formatSaveCountLabel(v)}`
                            : formatViewCountLabel(v)
                        }
                      >
                        {formatViewCountLabel(v)}
                        {isAdmin ? (
                          <>
                            {" "}
                            <span className="text-muted">·</span> {formatSaveCountLabel(v)}
                          </>
                        ) : null}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!removeFavorite(v.id)) {
                          showToast("Could not update — enable storage for this site.");
                        }
                      }}
                      className="text-sm text-muted hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0"
                      aria-label="Remove from saved"
                    >
                      Remove
                    </button>
                  </div>
                  </div>
                </div>
              </motion.li>
            ))}
          </motion.ul>
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg border border-border bg-card shadow-lg px-4 py-3 text-sm font-medium text-foreground toast-notification"
            >
              {toastMessage}
            </div>
          )}
        </>
      )}
    </main>
  );
}
