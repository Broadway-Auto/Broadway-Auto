"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import VehicleForm from "../../components/VehicleForm";
import VehicleList from "../../components/VehicleList";
import { useAuth } from "../../components/AuthProvider";

export default function CreatePage() {
  const router = useRouter();
  const { isAdmin, isLoading } = useAuth();
  const [isDirty, setDirty] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!isAdmin) {
      router.replace("/admin/login?redirect=/create");
    }
  }, [isAdmin, isLoading, router]);

  const handleEscape = useCallback(() => {
    if (isDirty) {
      const discard = window.confirm("You have entered information. Discard and go back?");
      if (discard) router.back();
    } else {
      router.back();
    }
  }, [isDirty, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleEscape();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleEscape]);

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
      <div className="flex items-center gap-4 mb-6">
        <button
          type="button"
          onClick={handleEscape}
          className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
      </div>

      <VehicleForm
        onSessionExpired={() => router.replace("/admin/login?redirect=/create")}
        showFloatingSubmit
        onDirtyChange={setDirty}
      />
      <VehicleList showAddLink={false} title="Current vehicles" />
    </div>
  );
}
