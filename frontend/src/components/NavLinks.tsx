"use client";

import { useState, useCallback, useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { AdminMenuItems, DesktopAdminNavDropdown } from "./AdminNavMenu";
import { ThemeToggle } from "./ThemeToggle";
import { FACEBOOK_PAGE_URL, GOOGLE_MAPS_URL } from "../config/site";

const linkClass = "hover:text-foreground transition-colors";
/** Header nav text size: use text-xs | text-sm | text-base | text-lg */
const navLeftTextSize = "text-lg";
const navRightTextSize = "text-sm";
const logoIconDark = "broadway-auto-logo-outline-with-highlight-dark.svg";
const logoIconLight = "broadway-auto-logo-outline-with-highlight-light.svg";
const logoLigatureDark = "ba-ligature-dark.svg";
const logoLigatureLight = "ba-ligature-light.svg";

/** True when this nav item should show as the current page (Inventory = home + vehicle detail + create + admin sold). */
export function isNavHrefActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return (
      pathname === "/" ||
      pathname.startsWith("/vehicle/") ||
      pathname === "/create" ||
      pathname === "/admin/sold"
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Larger hit area + label scales on hover (ease-in grow / ease-out shrink). */
function NavLeftLink({
  href,
  pathname,
  mobile,
  children,
  onNavigate,
}: {
  href: string;
  pathname: string;
  mobile?: boolean;
  children: ReactNode;
  onNavigate?: () => void;
}) {
  const active = isNavHrefActive(pathname, href);
  const label =
    "inline-block origin-center will-change-transform transition-[transform] duration-[220ms] ease-out motion-reduce:transition-none motion-reduce:group-hover:scale-100 group-hover:scale-[1.08] group-hover:duration-[220ms] group-hover:ease-in" +
    (mobile ? "" : " whitespace-nowrap");
  const shell = mobile
    ? `group flex w-full min-h-[48px] items-center rounded-lg px-4 py-3 text-left ${navLeftTextSize}`
    : `group inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-4 py-2.5 -mx-0.5 ${navLeftTextSize}`;
  const tone = active ? "font-bold text-primary" : `text-muted ${linkClass}`;
  return (
    <Link
      href={href}
      className={`${shell} ${tone}`}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
    >
      <span className={label}>{children}</span>
    </Link>
  );
}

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

/** Facebook: opens the shop page in a new tab. */
export function FacebookPageLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={FACEBOOK_PAGE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors ${className}`}
      aria-label="Broadway Auto on Facebook"
    >
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    </a>
  );
}

/** Left nav: Inventory, Saved, Reviews, About Us. Active route uses primary color + bold. */
export function NavLinksLeft() {
  const pathname = usePathname() ?? "/";
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <NavLeftLink href="/" pathname={pathname}>
        Inventory
      </NavLeftLink>
      <NavLeftLink href="/saved" pathname={pathname}>
        Saved
      </NavLeftLink>
      <NavLeftLink href="/reviews" pathname={pathname}>
        Reviews
      </NavLeftLink>
      <NavLeftLink href="/about" pathname={pathname}>
        About Us
      </NavLeftLink>
    </div>
  );
}

/** Right nav: Admin menu (login or dashboard links + log out), map pin, theme toggle. */
export function NavLinksRight() {
  return (
    <div className={`flex items-center gap-6 ${navRightTextSize} text-muted`}>
      <DesktopAdminNavDropdown linkClass={linkClass} />
      <div className="flex items-center gap-0.5">
        <LocationMapLink className="p-2 -m-0.5" />
        <FacebookPageLink className="p-2 -m-0.5" />
      </div>
      <ThemeToggle />
    </div>
  );
}

/** Responsive nav: logo + desktop left/right links; mobile = hamburger + dropdown. */
export function ResponsiveNav() {
  const pathname = usePathname() ?? "/";
  const [menuState, setMenuState] = useState({ open: false, pathname });
  const menuOpen = menuState.open && menuState.pathname === pathname;
  const { isLoading } = useAuth();
  const closeMenu = useCallback(() => {
    setMenuState((state) => ({ ...state, open: false }));
  }, []);
  const menuRef = useRef<HTMLDivElement>(null);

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
          {/* Theme-specific SVGs (neon filters); next/image is a poor fit for local filter SVGs */}
          {/* eslint-disable @next/next/no-img-element */}
          <span className="contents">
            <img
              src={`/${logoLigatureLight}`}
              alt="Broadway Auto"
              width={240}
              height={240}
              className="block h-10 w-auto object-contain sm:hidden dark:hidden"
            />
            <img
              src={`/${logoLigatureDark}`}
              alt="Broadway Auto"
              width={240}
              height={240}
              className="hidden h-10 w-auto object-contain dark:max-sm:block sm:hidden"
            />
            <img
              src={`/${logoIconLight}`}
              alt="Broadway Auto"
              width={304}
              height={169}
              className="hidden h-16 w-auto object-contain sm:block dark:hidden"
            />
            <img
              src={`/${logoIconDark}`}
              alt="Broadway Auto"
              width={304}
              height={169}
              className="hidden h-16 w-auto object-contain dark:sm:block"
            />
          </span>
          {/* eslint-enable @next/next/no-img-element */}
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
      <div ref={menuRef} className="md:hidden flex items-center gap-0.5">
        <LocationMapLink className="p-2" />
        <FacebookPageLink className="p-2" />
        <button
          type="button"
          onClick={() => setMenuState((state) => ({ ...state, open: !state.open }))}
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
            <nav className="flex flex-col gap-0.5">
              <NavLeftLink href="/" pathname={pathname} mobile onNavigate={closeMenu}>
                Inventory
              </NavLeftLink>
              <NavLeftLink href="/saved" pathname={pathname} mobile onNavigate={closeMenu}>
                Saved
              </NavLeftLink>
              <NavLeftLink href="/reviews" pathname={pathname} mobile onNavigate={closeMenu}>
                Reviews
              </NavLeftLink>
              <NavLeftLink href="/about" pathname={pathname} mobile onNavigate={closeMenu}>
                About Us
              </NavLeftLink>
              <div className="h-px bg-border my-2" />
              {!isLoading && (
                <div className="flex flex-col gap-0.5 py-1">
                  <p className={`${navRightTextSize} font-semibold text-foreground/90 px-3 pt-2 pb-1`}>Admin menu</p>
                  <AdminMenuItems
                    onNavigate={closeMenu}
                    itemClassName={`${navRightTextSize} text-muted py-3 px-3 rounded-lg w-full ${linkClass}`}
                  />
                </div>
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
