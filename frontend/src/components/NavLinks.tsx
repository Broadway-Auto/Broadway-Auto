"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { ThemeToggle } from "./ThemeToggle";

const linkClass = "hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors";
/** Header nav text size: use text-xs | text-sm | text-base | text-lg */
const navLeftTextSize = "text-lg";
const navRightTextSize = "text-sm";

/** Left nav: Home, Inventory, Add Vehicle (when admin). Renders adjacent to the logo. */
export function NavLinksLeft() {
  const { isAdmin, isLoading } = useAuth();

  return (
    <div className={`flex items-center gap-6 ${navLeftTextSize} text-neutral-600 dark:text-neutral-400`}>
      <Link href="/" className={linkClass}>
        Home
      </Link>
      <Link href="/inventory" className={linkClass}>
        Inventory
      </Link>
      <Link href="/saved" className={linkClass}>
        Saved
      </Link>
      {!isLoading && isAdmin && (
        <Link href="/create" className={linkClass}>
          Add Vehicle
        </Link>
      )}
    </div>
  );
}

/** Right nav: Admin, Log out, theme toggle. */
export function NavLinksRight() {
  const { isAdmin, isLoading, logout } = useAuth();

  return (
    <div className={`flex items-center gap-6 ${navRightTextSize} text-neutral-600 dark:text-neutral-400`}>
      {!isLoading && (
        <>
          {isAdmin ? (
            <>
              <Link href="/admin" className={linkClass}>
                Admin
              </Link>
              <button
                type="button"
                onClick={logout}
                className={linkClass}
              >
                Log out
              </button>
            </>
          ) : (
            <Link href="/admin/login" className={linkClass}>
              Admin
            </Link>
          )}
        </>
      )}
      <ThemeToggle />
    </div>
  );
}
