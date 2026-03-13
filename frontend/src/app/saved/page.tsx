"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { VehicleDto } from "../../models/Vehicle";
import { getVehicles, prefetchVehicle } from "../../lib/vehicleApi";
import { toSameOriginImageUrl } from "../../lib/imageUrl";
import { useFavorites } from "../../components/FavoritesProvider";

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

export default function SavedPage() {
  const { favoriteIds, removeFavorite } = useFavorites();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(new Set());

  useEffect(() => {
    getVehicles()
      .then(setVehicles)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicles"));
  }, []);

  const savedVehicles = favoriteIds
    .map((id) => vehicles.find((v) => v.id === id))
    .filter((v): v is VehicleDto => v != null);

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Saved vehicles</h1>
        <Link
          href="/"
          className="text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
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
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-10 text-center">
          <p className="text-neutral-600 dark:text-neutral-400 mb-4">You haven&apos;t saved any vehicles yet.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-primary text-white px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Browse inventory
          </Link>
        </div>
      )}

      {!error && favoriteIds.length > 0 && vehicles.length === 0 && (
        <p className="text-neutral-500 dark:text-neutral-400">Loading your saved vehicles…</p>
      )}

      {!error && favoriteIds.length > 0 && vehicles.length > 0 && savedVehicles.length === 0 && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-10 text-center">
          <p className="text-neutral-600 dark:text-neutral-400">None of your saved vehicles are in the inventory anymore.</p>
          <Link href="/" className="mt-4 inline-block text-primary hover:underline text-sm">Browse inventory</Link>
        </div>
      )}

      {!error && savedVehicles.length > 0 && (
        <>
          <p className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">
            {savedVehicles.length} saved vehicle{savedVehicles.length !== 1 ? "s" : ""}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedVehicles.map((v) => (
              <li key={v.id} className="min-h-0 flex">
                <div className="flex flex-col w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 overflow-hidden shadow-sm">
                  <Link
                    href={`/vehicle/${v.id}`}
                    onMouseEnter={() => prefetchVehicle(v.id)}
                    className="flex flex-col flex-1 p-5 hover:bg-neutral-50/50 dark:hover:bg-neutral-700/30 transition-colors"
                  >
                    <div className="w-full flex-shrink-0 mb-4 rounded-lg bg-neutral-100 dark:bg-neutral-700 overflow-hidden relative" style={{ paddingBottom: "100%" }}>
                      <div className="absolute inset-0">
                        {v.imageUrls?.[0] ? (
                          failedImageUrls.has(v.imageUrls[0]) ? (
                            <span className="flex items-center justify-center w-full h-full text-neutral-400 dark:text-neutral-500 text-sm">No image</span>
                          ) : (
                            <img
                              src={toSameOriginImageUrl(v.imageUrls[0])}
                              alt={`${v.year} ${v.make} ${v.model}`}
                              className="w-full h-full object-cover object-center block"
                              loading="lazy"
                              onError={() => setFailedImageUrls((prev) => new Set(prev).add(v.imageUrls![0]))}
                            />
                          )
                        ) : (
                          <span className="flex items-center justify-center w-full h-full text-neutral-400 dark:text-neutral-500 text-sm">No image</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col flex-1 min-h-0">
                      <h2 className="font-semibold text-neutral-900 dark:text-neutral-100 text-lg line-clamp-2">
                        {v.year} {v.make} {v.model}
                      </h2>
                      <p className="mt-1 text-neutral-600 dark:text-neutral-400 text-sm line-clamp-1">
                        {[v.transmission, v.fuelType, v.drive].filter(Boolean).join(" · ") || "—"}
                      </p>
                      <div className="mt-auto pt-3 flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">{formatPrice(v.price)}</span>
                        <span className="text-neutral-500 dark:text-neutral-400 text-sm">{formatMileage(v.mileage)}</span>
                      </div>
                    </div>
                  </Link>
                  <div className="border-t border-neutral-200 dark:border-neutral-700 px-4 py-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeFavorite(v.id)}
                      className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      aria-label="Remove from saved"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
