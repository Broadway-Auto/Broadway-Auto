"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";

const menuItemClass =
  "block w-full text-left px-4 py-2.5 text-sm text-muted hover:bg-surface-hover hover:text-foreground transition-colors rounded-md mx-1";

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`ml-1 h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

type MenuPanelProps = {
  onNavigate: () => void;
  /** Extra classes for the scrollable menu column (mobile drawer uses larger tap targets). */
  itemClassName?: string;
};

export function AdminMenuItems({ onNavigate, itemClassName = menuItemClass }: MenuPanelProps) {
  const pathname = usePathname();
  const { isAdmin, isLoading, logout } = useAuth();
  const loginHref = `/admin/login?redirect=${encodeURIComponent(pathname || "/")}`;

  if (isLoading) return null;

  if (!isAdmin) {
    return (
      <Link href={loginHref} role="menuitem" className={itemClassName} onClick={onNavigate}>
        Log in
      </Link>
    );
  }

  return (
    <>
      <Link href="/admin/analytics" role="menuitem" className={itemClassName} onClick={onNavigate}>
        Analytics
      </Link>
      <Link href="/admin/tools" role="menuitem" className={itemClassName} onClick={onNavigate}>
        Tools & settings
      </Link>
      <Link href="/admin" role="menuitem" className={itemClassName} onClick={onNavigate}>
        Admin management
      </Link>
      <Link href="/admin/sold" role="menuitem" className={itemClassName} onClick={onNavigate}>
        Sold vehicles
      </Link>
      <Link href="/create" role="menuitem" className={itemClassName} onClick={onNavigate}>
        Add vehicle
      </Link>
      <div className="my-1 h-px bg-border mx-3" role="separator" />
      <button
        type="button"
        role="menuitem"
        className={itemClassName}
        onClick={() => {
          onNavigate();
          logout();
        }}
      >
        Log out
      </button>
    </>
  );
}

/** Desktop: “Admin” trigger + dropdown panel. */
export function DesktopAdminNavDropdown({ linkClass }: { linkClass: string }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { isLoading } = useAuth();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    queueMicrotask(() => setOpen(false));
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (isLoading) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        className={`inline-flex items-center ${linkClass}`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="admin-nav-menu"
        id="admin-nav-trigger"
        onClick={() => setOpen((o) => !o)}
      >
        Admin
        <Chevron open={open} />
      </button>
      {open && (
        <div
          id="admin-nav-menu"
          role="menu"
          aria-labelledby="admin-nav-trigger"
          className="absolute right-0 top-full z-30 mt-1 min-w-[13.5rem] rounded-lg border border-border bg-card py-2 shadow-lg"
        >
          <AdminMenuItems onNavigate={close} />
        </div>
      )}
    </div>
  );
}
