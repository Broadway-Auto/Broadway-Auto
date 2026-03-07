"use client";

import { useEffect, useState } from "react";
import { VehicleDto } from "../models/Vehicle";
import { getVehicles, prefetchVehicle } from "../lib/vehicleApi";
import { toSameOriginImageUrl } from "../lib/imageUrl";
import Link from "next/link";
import { useAuth } from "./AuthProvider";

type VehicleListProps = {
  /** When false, hides the "Add Vehicle" link (e.g. when used on the create page). When true, the link is only shown when an admin is logged in. Default true. */
  showAddLink?: boolean;
  /** Optional title. Default is "Vehicle Inventory". */
  title?: string;
};

const IMAGE_TOGGLE_STORAGE_KEY = "broadway-auto-list-show-images";

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

function getStoredShowImages(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = localStorage.getItem(IMAGE_TOGGLE_STORAGE_KEY);
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
}

export default function VehicleList({ showAddLink = true, title = "Vehicle Inventory" }: VehicleListProps) {
  const { isAdmin } = useAuth();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showImages, setShowImages] = useState(true);
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(new Set());

  useEffect(() => {
    setShowImages(getStoredShowImages());
  }, []);

  useEffect(() => {
    getVehicles()
      .then(setVehicles)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicles"));
  }, []);

  const handleToggleImages = () => {
    const next = !showImages;
    setShowImages(next);
    try {
      localStorage.setItem(IMAGE_TOGGLE_STORAGE_KEY, String(next));
    } catch {
      // ignore
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggleImages}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
            aria-pressed={showImages}
            aria-label={showImages ? "Hide images (list only)" : "Show images"}
          >
            {showImages ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                </svg>
                Images on
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                List only
              </>
            )}
          </button>
          {showAddLink && isAdmin && (
            <Link
              href="/create"
              className="inline-flex items-center justify-center rounded-lg bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-sm font-medium text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
            >
              Add Vehicle
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3 text-sm">
          {error} — make sure the backend is running (e.g. <code className="rounded bg-red-100 dark:bg-red-900/50 px-1">dotnet run</code> in backend/VehicleInventory).
        </div>
      )}

      {!error && vehicles.length === 0 && (
        <p className="text-neutral-500 dark:text-neutral-400">No vehicles in inventory yet.</p>
      )}

      {!error && vehicles.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {vehicles.map((v) => (
            <li key={v.id} className="min-h-0 flex">
              <Link
                href={`/vehicle/${v.id}`}
                onMouseEnter={() => prefetchVehicle(v.id)}
                className="flex flex-col w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-5 shadow-sm hover:border-neutral-300 dark:hover:border-neutral-600 hover:shadow-md transition-all"
              >
                {/* Square crop; padding-bottom hack for reliable height on iOS Safari */}
                {showImages && (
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
                            loading="eager"
                            decoding="async"
                            onError={() => setFailedImageUrls((prev) => new Set(prev).add(v.imageUrls![0]))}
                          />
                        )
                      ) : (
                        <span className="flex items-center justify-center w-full h-full text-neutral-400 dark:text-neutral-500 text-sm">No image</span>
                      )}
                    </div>
                  </div>
                )}
                <div className="flex flex-col flex-1 min-h-0">
                  <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-lg line-clamp-2">
                    {v.year} {v.make} {v.model}
                  </h3>
                  <p className="mt-1 text-neutral-600 dark:text-neutral-400 text-sm line-clamp-1">
                    {[v.transmission, v.fuelType, v.drive].filter(Boolean).join(" · ") || "—"}
                  </p>
                  {v.engine && (
                    <p className="mt-0.5 text-neutral-500 dark:text-neutral-500 text-xs line-clamp-1">{v.engine}</p>
                  )}
                  <div className="mt-auto pt-3 flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">{formatPrice(v.price)}</span>
                    <span className="text-neutral-500 dark:text-neutral-400 text-sm">{formatMileage(v.mileage)}</span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
