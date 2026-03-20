"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { ThemeToggle } from "./ThemeToggle";
import { GOOGLE_MAPS_URL } from "../config/site";

const linkClass = "hover:text-foreground transition-colors";
/** Header nav text size: use text-xs | text-sm | text-base | text-lg */
const navLeftTextSize = "text-lg";
const navRightTextSize = "text-sm";

/** Map pin: opens Google Maps in a new tab. */
export function LocationMapLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={GOOGLE_MAPS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors ${className}`}
      aria-label="Open Broadway Auto location in Google Maps"
    >
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    </a>
  );
}

/** Left nav: Home, Saved, Reviews, About Us, Add Vehicle (when admin). Renders adjacent to the logo. */
export function NavLinksLeft() {
  const { isAdmin, isLoading } = useAuth();

  return (
    <div className={`flex items-center gap-6 ${navLeftTextSize} text-muted`}>
      <Link href="/" className={linkClass}>
        Home
      </Link>
      <Link href="/saved" className={linkClass}>
        Saved
      </Link>
      <Link href="/reviews" className={linkClass}>
        Reviews
      </Link>
      <Link href="/about" className={linkClass}>
        About Us
      </Link>
      {!isLoading && isAdmin && (
        <>
          <Link href="/admin/sold" className={linkClass}>
            Sold
          </Link>
          <Link href="/create" className={linkClass}>
            Add Vehicle
          </Link>
        </>
      )}
    </div>
  );
}

/** Right nav: Admin, Log out, theme toggle. */
export function NavLinksRight() {
  const { isAdmin, isLoading, logout } = useAuth();

  return (
    <div className={`flex items-center gap-6 ${navRightTextSize} text-muted`}>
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
      <LocationMapLink className="p-2 -m-0.5" />
      <ThemeToggle />
    </div>
  );
}

/** Responsive nav: logo + desktop left/right links; mobile = hamburger + dropdown. */
export function ResponsiveNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { isAdmin, isLoading, logout } = useAuth();
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [menuOpen, closeMenu]);

  return (
    <>
      {/* Logo + left links (desktop) */}
      <div className="flex items-center gap-6 flex-1 min-w-0">
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg text-foreground tracking-tight shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/ba-logo-nb-ink.svg" alt="" width={57} height={32} className="h-16 w-auto object-contain" />
        </Link>
        <div className="hidden md:flex items-center gap-6">
          <NavLinksLeft />
        </div>
      </div>
      {/* Right links (desktop) */}
      <div className="hidden md:flex items-center gap-6">
        <NavLinksRight />
      </div>

      {/* Mobile: hamburger + dropdown (wrapper for click-outside) */}
      <div ref={menuRef} className="md:hidden flex items-center gap-1">
        <LocationMapLink className="p-2" />
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Mobile dropdown */}
        {menuOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 top-16 z-10 bg-foreground/20 backdrop-blur-[2px]"
            aria-hidden
            onClick={closeMenu}
          />
          <div
            className="md:hidden fixed left-0 right-0 top-16 z-20 border-b border-border bg-card shadow-lg py-4 px-4"
            role="dialog"
            aria-label="Navigation menu"
          >
            <nav className="flex flex-col gap-1">
              <Link href="/" className={`${navLeftTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                Home
              </Link>
              <Link href="/saved" className={`${navLeftTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                Saved
              </Link>
              <Link href="/reviews" className={`${navLeftTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                Reviews
              </Link>
              <Link href="/about" className={`${navLeftTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                About Us
              </Link>
              {!isLoading && isAdmin && (
                <>
                  <Link href="/admin/sold" className={`${navLeftTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                    Sold
                  </Link>
                  <Link href="/create" className={`${navLeftTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                    Add Vehicle
                  </Link>
                </>
              )}
              <div className="h-px bg-border my-2" />
              {!isLoading && (
                <>
                  {isAdmin ? (
                    <>
                      <Link href="/admin" className={`${navRightTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                        Admin
                      </Link>
                      <button
                        type="button"
                        onClick={() => { closeMenu(); logout(); }}
                        className={`${navRightTextSize} text-muted py-3 px-3 rounded-lg text-left w-full ${linkClass}`}
                      >
                        Log out
                      </button>
                    </>
                  ) : (
                    <Link href="/admin/login" className={`${navRightTextSize} text-muted py-3 px-3 rounded-lg ${linkClass}`} onClick={closeMenu}>
                      Admin
                    </Link>
                  )}
                </>
              )}
              <div className="flex items-center gap-2 py-3 px-3 mt-2">
                <span className={`${navRightTextSize} text-muted`}>Theme</span>
                <ThemeToggle />
              </div>
            </nav>
          </div>
        </>
        )}
      </div>
    </>
  );
}
