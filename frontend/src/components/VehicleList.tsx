"use client";

import { useEffect, useState } from "react";
import { VehicleDto } from "../models/Vehicle";
import { getVehicles } from "../lib/vehicleApi";
import Link from "next/link";

type VehicleListProps = {
  /** When false, hides the "Add Vehicle" link (e.g. when used on the create page). Default true. */
  showAddLink?: boolean;
  /** Optional title. Default is "Vehicle Inventory". */
  title?: string;
};

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

export default function VehicleList({ showAddLink = true, title = "Vehicle Inventory" }: VehicleListProps) {
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getVehicles()
      .then(setVehicles)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicles"));
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2>
        {showAddLink && (
          <Link
            href="/create"
            className="inline-flex items-center justify-center rounded-lg bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-sm font-medium text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
          >
            Add Vehicle
          </Link>
        )}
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
                className="flex flex-col w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-5 shadow-sm hover:border-neutral-300 dark:hover:border-neutral-600 hover:shadow-md transition-all"
              >
                {/* Standard 3:4 crop in list; click through to detail for full image */}
                <div className="aspect-[3/4] rounded-lg bg-neutral-100 dark:bg-neutral-700 mb-4 overflow-hidden flex-shrink-0 relative">
                  {v.imageUrls?.[0] ? (
                    <img
                      src={v.imageUrls[0]}
                      alt={`${v.year} ${v.make} ${v.model}`}
                      className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-neutral-400 dark:text-neutral-500 text-sm">No image</span>
                  )}
                </div>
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
