"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../../components/AuthProvider";

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { isAdmin, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      router.replace("/admin/login?redirect=/admin/analytics");
    }
  }, [isAdmin, isLoading, router]);

  if (isLoading || !isAdmin) {
    return (
      <main className="p-8 max-w-md mx-auto">
        <p className="text-muted">Loading…</p>
      </main>
    );
  }

  return (
    <main className="p-8 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-2">Analytics</h1>
      <p className="text-muted text-sm mb-6">
        Traffic and inventory metrics can live here as you grow the admin toolset.
      </p>
      <Link href="/" className="text-sm text-muted hover:underline">
        ← Back to site
      </Link>
    </main>
  );
}
