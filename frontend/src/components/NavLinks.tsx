"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { ThemeToggle } from "./ThemeToggle";

export function NavLinks() {
  const { isAdmin, isLoading, logout } = useAuth();

  return (
    <div className="flex items-center gap-6 text-sm text-neutral-600 dark:text-neutral-400">
      <Link href="/" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
        Home
      </Link>
      <Link href="/inventory" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
        Inventory
      </Link>
      {!isLoading && (
        <>
          {isAdmin ? (
            <>
              <Link href="/create" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
                Add Vehicle
              </Link>
              <Link href="/admin" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
                Admin
              </Link>
              <button
                type="button"
                onClick={logout}
                className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
              >
                Log out
              </button>
            </>
          ) : (
            <Link href="/admin/login" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
              Admin
            </Link>
          )}
        </>
      )}
      <ThemeToggle />
    </div>
  );
}
