"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { VehicleDto } from "../../../models/Vehicle";
import { getVehicle, deleteVehicle } from "../../../lib/vehicleApi";
import VehicleImageCarousel from "../../../components/VehicleImageCarousel";
import { useAuth } from "../../../components/AuthProvider";

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

export default function VehicleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;
  const { isAdmin } = useAuth();
  const [vehicle, setVehicle] = useState<VehicleDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const handleEscape = useCallback(() => {
    if (lightboxOpen) {
      setLightboxOpen(false);
    } else {
      router.push("/");
    }
  }, [lightboxOpen, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleEscape();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleEscape]);

  useEffect(() => {
    if (!id) return; 
    getVehicle(id)
      .then(setVehicle)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicle"));
  }, [id]);

  if (error) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3">
          {error}
        </div>
        <Link href="/" className="mt-4 inline-block text-neutral-600 dark:text-neutral-400 hover:underline">← Back to inventory</Link>
      </main>
    );
  }

  if (!vehicle) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <p className="text-neutral-500 dark:text-neutral-400">Loading…</p>
      </main>
    );
  }

  const specItems = [
    vehicle.engine && { label: "Engine", value: vehicle.engine },
    vehicle.drive && { label: "Drive", value: vehicle.drive },
    vehicle.transmission && { label: "Transmission", value: vehicle.transmission },
    vehicle.fuelType && { label: "Fuel type", value: vehicle.fuelType },
    vehicle.title && { label: "Title", value: vehicle.title },
    vehicle.doors ? { label: "Doors", value: String(vehicle.doors) } : null,
    vehicle.seats ? { label: "Seats", value: String(vehicle.seats) } : null,
    vehicle.exterior && { label: "Exterior", value: vehicle.exterior },
    vehicle.interior && { label: "Interior", value: vehicle.interior },
    vehicle.vin && { label: "VIN", value: vehicle.vin },
    vehicle.stockNumber ? { label: "Stock #", value: String(vehicle.stockNumber) } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const perfItems = [
    vehicle.mpgCity ? { label: "MPG city", value: String(vehicle.mpgCity) } : null,
    vehicle.mpgHighway ? { label: "MPG highway", value: String(vehicle.mpgHighway) } : null,
    vehicle.mpgCombined ? { label: "MPG combined", value: String(vehicle.mpgCombined) } : null,
    vehicle.horsepower ? { label: "Horsepower", value: String(vehicle.horsepower) } : null,
    vehicle.torque ? { label: "Torque (lb-ft)", value: String(vehicle.torque) } : null,
    vehicle.cylinders ? { label: "Cylinders", value: String(vehicle.cylinders) } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;

  return (
    <main className="min-h-screen bg-neutral-50/50 dark:bg-neutral-950/50">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link href="/" className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Back to inventory
          </Link>
          {isAdmin && (
            <div className="flex items-center gap-3">
              <Link
                href={`/vehicle/${id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
              >
                Edit
              </Link>
              {!deleteConfirm ? (
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
                >
                  Delete
                </button>
              ) : (
                <span className="flex items-center gap-2 text-sm">
                  <span className="text-neutral-600 dark:text-neutral-400">Remove this vehicle?</span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!id) return;
                      setDeleting(true);
                      try {
                        await deleteVehicle(id);
                        router.replace("/");
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Failed to delete");
                      } finally {
                        setDeleting(false);
                        setDeleteConfirm(false);
                      }
                    }}
                    disabled={deleting}
                    className="rounded bg-red-600 text-white px-2 py-1 text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                  >
                    {deleting ? "Deleting…" : "Yes, delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(false)}
                    disabled={deleting}
                    className="rounded border border-neutral-300 dark:border-neutral-600 px-2 py-1 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Lazy-susan / turntable image carousel */}
        <section className="mb-10">
          <VehicleImageCarousel
            imageUrls={vehicle.imageUrls?.length ? vehicle.imageUrls : []}
            alt={title}
            lightboxOpen={lightboxOpen}
            onLightboxOpenChange={setLightboxOpen}
          />
        </section>

        {/* Vehicle details — intuitive flow */}
        <div className="space-y-8">
          {/* Headline: title, price, mileage */}
          <section>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
              {title}
            </h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-4">
              <span className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">{formatPrice(vehicle.price)}</span>
              <span className="text-neutral-500 dark:text-neutral-400">{formatMileage(vehicle.mileage)}</span>
            </div>
          </section>

          {/* Specifications */}
          {specItems.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Specifications</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {specItems.map(({ label, value }) => (
                  <div key={label} className="flex justify-between sm:block gap-2">
                    <dt className="text-neutral-500 dark:text-neutral-400">{label}</dt>
                    <dd className="text-neutral-900 dark:text-neutral-100 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Performance */}
          {perfItems.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Performance</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {perfItems.map(({ label, value }) => (
                  <div key={label} className="flex justify-between sm:block gap-2">
                    <dt className="text-neutral-500 dark:text-neutral-400">{label}</dt>
                    <dd className="text-neutral-900 dark:text-neutral-100 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Description */}
          {vehicle.description && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-3">Description</h2>
              <p className="text-neutral-700 dark:text-neutral-300 text-sm whitespace-pre-wrap leading-relaxed">{vehicle.description}</p>
            </section>
          )}

          {/* Features */}
          {vehicle.features && vehicle.features.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-3">Features</h2>
              <ul className="flex flex-wrap gap-2">
                {vehicle.features.map((f, i) => (
                  <li key={i} className="rounded-full bg-neutral-200 dark:bg-neutral-700 px-3 py-1.5 text-sm text-neutral-800 dark:text-neutral-200">{f}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Maintenance records */}
          {vehicle.maintenanceRecords && vehicle.maintenanceRecords.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-3">Maintenance records</h2>
              <ul className="space-y-2">
                {vehicle.maintenanceRecords.map((rec, i) => (
                  <li key={i} className="rounded-lg border border-neutral-200 dark:border-neutral-600 p-3 text-sm">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">{rec.date}</span>
                    <span className="text-neutral-500 dark:text-neutral-400"> — {rec.description}</span>
                    <span className="text-neutral-500 dark:text-neutral-400"> ({formatMileage(rec.mileage)})</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Internal comments */}
          {vehicle.comments && (
            <section className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-6">
              <h2 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-2">Internal comments</h2>
              <p className="text-sm text-amber-900 dark:text-amber-100 whitespace-pre-wrap">{vehicle.comments}</p>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
