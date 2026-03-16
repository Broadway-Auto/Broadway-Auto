"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../components/AuthProvider";
import VehicleList from "../../../components/VehicleList";

export default function AdminSoldPage() {
  const router = useRouter();
  const { isAdmin, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      router.replace("/admin/login?redirect=/admin/sold");
    }
  }, [isAdmin, isLoading, router]);

  if (isLoading || !isAdmin) {
    return (
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <p className="text-muted">Loading…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <VehicleList title="Sold Vehicles" archivedOnly showAddLink={false} />
      </section>
    </main>
  );
}
