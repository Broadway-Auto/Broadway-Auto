"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import VehicleForm from "../../components/VehicleForm";
import VehicleList from "../../components/VehicleList";
import { useAuth } from "../../components/AuthProvider";

export default function CreatePage() {
  const router = useRouter();
  const { isAdmin, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!isAdmin) {
      router.replace("/admin/login?redirect=/create");
    }
  }, [isAdmin, isLoading, router]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <p className="text-neutral-500 dark:text-neutral-400">Loading…</p>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <VehicleForm onSessionExpired={() => router.replace("/admin/login?redirect=/create")} />
      <VehicleList showAddLink={false} title="Current vehicles" />
    </div>
  );
}
