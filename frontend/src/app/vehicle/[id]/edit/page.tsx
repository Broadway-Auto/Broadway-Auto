"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { VehicleDto } from "../../../../models/Vehicle";
import { CreateVehicleRequest } from "../../../../models/CreateVehicleRequest";
import { getVehicle } from "../../../../lib/vehicleApi";
import VehicleForm from "../../../../components/VehicleForm";
import { useAuth } from "../../../../components/AuthProvider";

function vehicleToInitialData(v: VehicleDto): CreateVehicleRequest {
  return {
    make: v.make ?? "",
    model: v.model ?? "",
    year: v.year ?? 0,
    price: v.price ?? 0,
    mileage: v.mileage ?? 0,
    transmission: v.transmission ?? "",
    fuelType: v.fuelType ?? "",
    title: v.title ?? "",
    engine: v.engine ?? "",
    drive: v.drive ?? "",
    vin: v.vin ?? "",
    exterior: v.exterior ?? "",
    interior: v.interior ?? "",
    doors: v.doors ?? 0,
    seats: v.seats ?? 0,
    mpgCity: v.mpgCity ?? 0,
    mpgHighway: v.mpgHighway ?? 0,
    mpgCombined: v.mpgCombined ?? 0,
    horsepower: v.horsepower ?? 0,
    torque: v.torque ?? 0,
    cylinders: v.cylinders ?? 0,
    stockNumber: v.stockNumber ?? 0,
    description: v.description ?? "",
    comments: v.comments ?? "",
    features: v.features ?? [],
    imageUrls: v.imageUrls ?? [],
    maintenanceRecords: (v.maintenanceRecords ?? []).map((r) => ({
      date: r.date,
      description: r.description,
      mileage: r.mileage,
    })),
    isArchived: v.isArchived,
    soldPrice: v.soldPrice ?? undefined,
    soldTo: v.soldTo ?? undefined,
    soldDate: v.soldDate ?? undefined,
    soldComments: v.soldComments ?? undefined,
  };
}

export default function VehicleEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [vehicle, setVehicle] = useState<VehicleDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDirty, setDirty] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace(`/admin/login?redirect=/vehicle/${id}/edit`);
      return;
    }
    if (!id) return;
    getVehicle(id)
      .then(setVehicle)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicle"));
  }, [id, isAdmin, authLoading, router]);

  const confirmThenNavigate = useCallback(
    (navigate: () => void) => {
      if (isDirty) {
        const discard = window.confirm("You have unsaved changes. Discard them and go back?");
        if (discard) navigate();
      } else {
        navigate();
      }
    },
    [isDirty]
  );

  const handleBackToVehicle = useCallback(() => {
    if (id) confirmThenNavigate(() => router.push(`/vehicle/${id}`));
  }, [id, confirmThenNavigate, router]);

  const handleEscape = useCallback(() => {
    confirmThenNavigate(() => router.back());
  }, [confirmThenNavigate, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleEscape();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleEscape]);

  if (authLoading || (!vehicle && !error)) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <p className="text-muted">Loading…</p>
      </main>
    );
  }

  if (!isAdmin) return null;

  if (error) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3">
          {error}
        </div>
        <Link href="/" className="mt-4 inline-block text-muted hover:underline">← Back to inventory</Link>
      </main>
    );
  }

  if (!vehicle) return null;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={handleBackToVehicle}
        className="inline-flex items-center gap-1 text-muted hover:text-foreground hover:underline transition-colors mb-6"
      >
        ← Back to vehicle
      </button>
      <VehicleForm
        vehicleId={id}
        initialData={vehicleToInitialData(vehicle)}
        onSessionExpired={() => router.replace(`/admin/login?redirect=/vehicle/${id}/edit`)}
        onDirtyChange={setDirty}
        showFloatingSubmit
      />
    </main>
  );
}
