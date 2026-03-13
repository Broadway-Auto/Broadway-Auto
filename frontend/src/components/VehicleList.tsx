"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { VehicleDto } from "../models/Vehicle";
import { getVehicles, prefetchVehicle, deleteVehicle } from "../lib/vehicleApi";
import { toSameOriginImageUrl } from "../lib/imageUrl";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { useFavorites } from "./FavoritesProvider";

type VehicleListProps = {
  /** When false, hides the "Add Vehicle" link (e.g. when used on the create page). When true, the link is only shown when an admin is logged in. Default true. */
  showAddLink?: boolean;
  /** Optional title. Default is "Vehicle Inventory". */
  title?: string;
};

const IMAGE_TOGGLE_STORAGE_KEY = "broadway-auto-list-show-images";

export type VehicleFilters = {
  make: string;
  model: string;
  yearMin: string;
  yearMax: string;
  priceMin: string;
  priceMax: string;
  mileageMin: string;
  mileageMax: string;
  transmission: string[];
  fuelType: string[];
  drive: string[];
  doors: string;
  seats: string;
};

const emptyFilters: VehicleFilters = {
  make: "",
  model: "",
  yearMin: "",
  yearMax: "",
  priceMin: "",
  priceMax: "",
  mileageMin: "",
  mileageMax: "",
  transmission: [],
  fuelType: [],
  drive: [],
  doors: "",
  seats: "",
};

function filterVehicles(vehicles: VehicleDto[], f: VehicleFilters): VehicleDto[] {
  return vehicles.filter((v) => {
    if (f.make && v.make !== f.make) return false;
    if (f.model && v.model !== f.model) return false;
    const year = v.year;
    if (f.yearMin) {
      const min = parseInt(f.yearMin, 10);
      if (!Number.isNaN(min) && year < min) return false;
    }
    if (f.yearMax) {
      const max = parseInt(f.yearMax, 10);
      if (!Number.isNaN(max) && year > max) return false;
    }
    if (f.priceMin) {
      const min = parseInt(f.priceMin, 10);
      if (!Number.isNaN(min) && v.price < min) return false;
    }
    if (f.priceMax) {
      const max = parseInt(f.priceMax, 10);
      if (!Number.isNaN(max) && v.price > max) return false;
    }
    if (f.mileageMin) {
      const min = parseInt(f.mileageMin, 10);
      if (!Number.isNaN(min) && v.mileage < min) return false;
    }
    if (f.mileageMax) {
      const max = parseInt(f.mileageMax, 10);
      if (!Number.isNaN(max) && v.mileage > max) return false;
    }
    if (f.transmission.length > 0 && !f.transmission.includes(v.transmission)) return false;
    if (f.fuelType.length > 0 && !f.fuelType.includes(v.fuelType)) return false;
    if (f.drive.length > 0 && !f.drive.includes(v.drive)) return false;
    if (f.doors && String(v.doors) !== f.doors) return false;
    if (f.seats && String(v.seats) !== f.seats) return false;
    return true;
  });
}

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

function getStoredShowImages(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = localStorage.getItem(IMAGE_TOGGLE_STORAGE_KEY);
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
}

export default function VehicleList({ showAddLink = true, title = "Vehicle Inventory" }: VehicleListProps) {
  const { isAdmin } = useAuth();
  const { toggleFavorite, isFavorite } = useFavorites();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showImages, setShowImages] = useState(true);
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<VehicleFilters>(emptyFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [toolbarHover, setToolbarHover] = useState(false);
  const [toolbarPinned, setToolbarPinned] = useState(false);
  const [toolbarTop, setToolbarTop] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inventoryGridRef = useRef<HTMLUListElement>(null);
  const toolbarExpanded = toolbarHover || toolbarPinned;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 2000);
  }, []);

  async function handleShare(e: React.MouseEvent, v: VehicleDto) {
    e.preventDefault();
    e.stopPropagation();
    const url = typeof window !== "undefined" ? `${window.location.origin}/vehicle/${v.id}` : "";
    const text = `Check out this vehicle: ${v.year} ${v.make} ${v.model}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${v.year} ${v.make} ${v.model}`, url, text });
        showToast("Shared!");
      } catch (err) {
        if ((err as Error).name !== "AbortError") showToast("Could not share");
      }
    } else {
      try {
        await navigator.clipboard?.writeText(url);
        showToast("Link copied!");
      } catch {
        showToast("Could not copy link");
      }
    }
  }

  function handleSave(e: React.MouseEvent, v: VehicleDto) {
    e.preventDefault();
    e.stopPropagation();
    const wasFavorite = isFavorite(v.id);
    toggleFavorite(v.id);
    showToast(wasFavorite ? "Removed from saved" : "Saved");
  }

  async function handleDelete(e: React.MouseEvent, v: VehicleDto) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Remove ${v.year} ${v.make} ${v.model} from inventory?`)) return;
    setDeletingId(v.id);
    try {
      await deleteVehicle(v.id);
      setVehicles((prev) => prev.filter((x) => x.id !== v.id));
      showToast("Vehicle removed");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setDeletingId(null);
    }
  }

  const TOOLBAR_TOP_MIN_PX = 4.5 * 16 + 8; // header + gap (8px matches left-2)

  const updateToolbarPosition = useCallback(() => {
    const grid = inventoryGridRef.current;
    if (!grid) return;
    const rect = grid.getBoundingClientRect();
    setToolbarTop(Math.max(TOOLBAR_TOP_MIN_PX, rect.top));
  }, []);

  useEffect(() => {
    setShowImages(getStoredShowImages());
  }, []);

  useEffect(() => {
    getVehicles()
      .then(setVehicles)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicles"));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && filtersOpen) {
        setFiltersOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filtersOpen]);

  const unique = useMemo(() => {
    const makes = [...new Set(vehicles.map((v) => v.make).filter(Boolean))].sort();
    const modelsByMake = new Map<string, string[]>();
    vehicles.forEach((v) => {
      if (!v.make || !v.model) return;
      if (!modelsByMake.has(v.make)) modelsByMake.set(v.make, []);
      const arr = modelsByMake.get(v.make)!;
      if (!arr.includes(v.model)) arr.push(v.model);
    });
    modelsByMake.forEach((arr) => arr.sort());
    const transmissions = [...new Set(vehicles.map((v) => v.transmission).filter(Boolean))].sort();
    const fuelTypes = [...new Set(vehicles.map((v) => v.fuelType).filter(Boolean))].sort();
    const drives = [...new Set(vehicles.map((v) => v.drive).filter(Boolean))].sort();
    const doors = [...new Set(vehicles.map((v) => v.doors).filter((n) => n != null && n > 0))].sort((a, b) => a - b).map(String);
    const seats = [...new Set(vehicles.map((v) => v.seats).filter((n) => n != null && n > 0))].sort((a, b) => a - b).map(String);
    return { makes, modelsByMake, transmissions, fuelTypes, drives, doors, seats };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => filterVehicles(vehicles, filters), [vehicles, filters]);

  useLayoutEffect(() => {
    if (filteredVehicles.length === 0) {
      setToolbarTop(null);
      return;
    }
    updateToolbarPosition();
    const ro = new ResizeObserver(updateToolbarPosition);
    const el = inventoryGridRef.current;
    if (el) ro.observe(el);
    window.addEventListener("scroll", updateToolbarPosition, { passive: true });
    window.addEventListener("resize", updateToolbarPosition);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", updateToolbarPosition);
      window.removeEventListener("resize", updateToolbarPosition);
    };
  }, [filteredVehicles.length, updateToolbarPosition]);

  const hasActiveFilters = useMemo(
    () =>
      filters.make !== "" ||
      filters.model !== "" ||
      filters.yearMin !== "" ||
      filters.yearMax !== "" ||
      filters.priceMin !== "" ||
      filters.priceMax !== "" ||
      filters.mileageMin !== "" ||
      filters.mileageMax !== "" ||
      filters.transmission.length > 0 ||
      filters.fuelType.length > 0 ||
      filters.drive.length > 0 ||
      filters.doors !== "" ||
      filters.seats !== "",
    [filters]
  );

  const updateFilter = <K extends keyof VehicleFilters>(key: K, value: VehicleFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const toggleArrayFilter = (key: "transmission" | "fuelType" | "drive", value: string) => {
    setFilters((prev) => {
      const arr = prev[key];
      const next = arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value];
      return { ...prev, [key]: next };
    });
  };

  const clearFilters = () => setFilters(emptyFilters);

  const handleToggleImages = () => {
    const next = !showImages;
    setShowImages(next);
    try {
      localStorage.setItem(IMAGE_TOGGLE_STORAGE_KEY, String(next));
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative">
      {/* Backdrop: click to close aside */}
      {!error && vehicles.length > 0 && filtersOpen && (
        <button
          type="button"
          onClick={() => setFiltersOpen(false)}
          className="fixed inset-0 z-30 bg-black/20 dark:bg-black/40 backdrop-blur-[1px]"
          aria-label="Close filters"
        />
      )}

      {/* Left aside: expands from left to right, scrollable filter form */}
      {!error && vehicles.length > 0 && (
        <aside
          className="fixed left-0 top-0 bottom-0 z-40 overflow-hidden transition-[width] duration-300 ease-out"
          style={{ width: filtersOpen ? 320 : 0 }}
          aria-hidden={!filtersOpen}
        >
          <div className="h-full w-[320px] border-r border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl flex flex-col">
            <div className="flex items-center justify-between shrink-0 px-4 py-3 border-b border-neutral-200 dark:border-neutral-700">
              <span className="font-medium text-neutral-900 dark:text-neutral-100">Filters</span>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                aria-label="Close filters"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Make</label>
                    <select
                      value={filters.make}
                      onChange={(e) => {
                        updateFilter("make", e.target.value);
                        updateFilter("model", "");
                      }}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm text-neutral-900 dark:text-neutral-100"
                    >
                      <option value="">Any</option>
                      {unique.makes.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Model</label>
                    <select
                      value={filters.model}
                      onChange={(e) => updateFilter("model", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm text-neutral-900 dark:text-neutral-100"
                    >
                      <option value="">Any</option>
                      {(filters.make ? unique.modelsByMake.get(filters.make) ?? [] : []).map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Year</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.yearMin}
                      onChange={(e) => updateFilter("yearMin", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    />
                    <span className="text-neutral-400 shrink-0">–</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.yearMax}
                      onChange={(e) => updateFilter("yearMax", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Price ($)</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.priceMin}
                      onChange={(e) => updateFilter("priceMin", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    />
                    <span className="text-neutral-400 shrink-0">–</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.priceMax}
                      onChange={(e) => updateFilter("priceMax", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Mileage</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.mileageMin}
                      onChange={(e) => updateFilter("mileageMin", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    />
                    <span className="text-neutral-400 shrink-0">–</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.mileageMax}
                      onChange={(e) => updateFilter("mileageMax", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Transmission</label>
                  <div className="flex flex-wrap gap-3">
                    {unique.transmissions.map((t) => (
                      <label key={t} className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filters.transmission.includes(t)}
                          onChange={() => toggleArrayFilter("transmission", t)}
                          className="rounded border-neutral-400"
                        />
                        {t}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Fuel type</label>
                  <div className="flex flex-wrap gap-3">
                    {unique.fuelTypes.map((ft) => (
                      <label key={ft} className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filters.fuelType.includes(ft)}
                          onChange={() => toggleArrayFilter("fuelType", ft)}
                          className="rounded border-neutral-400"
                        />
                        {ft}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Drive</label>
                  <div className="flex flex-wrap gap-3">
                    {unique.drives.map((d) => (
                      <label key={d} className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filters.drive.includes(d)}
                          onChange={() => toggleArrayFilter("drive", d)}
                          className="rounded border-neutral-400"
                        />
                        {d}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Doors</label>
                    <select
                      value={filters.doors}
                      onChange={(e) => updateFilter("doors", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    >
                      <option value="">Any</option>
                      {unique.doors.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Seats</label>
                    <select
                      value={filters.seats}
                      onChange={(e) => updateFilter("seats", e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm"
                    >
                      <option value="">Any</option>
                      {unique.seats.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Free-floating toolbar: fixed to viewport left, below header */}
      {!error && vehicles.length > 0 && !filtersOpen && (
        <div
          className="fixed left-2 sm:left-3 z-50"
          style={{ top: toolbarTop != null ? toolbarTop : TOOLBAR_TOP_MIN_PX }}
          role="presentation"
        >
          <div
            className={`flex flex-col rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg overflow-hidden transition-[width,box-shadow] duration-400 ease-in-out ${
              toolbarExpanded ? "w-auto" : "w-12"
            }`}
            onMouseEnter={() => setToolbarHover(true)}
            onMouseLeave={() => setToolbarHover(false)}
            role="toolbar"
          >
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className={`inline-flex items-center rounded-t-xl py-3 text-sm font-medium whitespace-nowrap transition-[color,background-color,gap,padding,justify-content] duration-300 ease-in-out ${
                toolbarExpanded ? "justify-start gap-2 px-4" : "justify-center gap-0 px-3"
              } ${
                filtersOpen
                  ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
                  : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800"
              }`}
              aria-expanded={filtersOpen}
              aria-label={hasActiveFilters ? "Filters (active)" : "Filters"}
            >
              {hasActiveFilters ? (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M3.792 2.938A49.069 49.069 0 0112 2.25c2.797 0 5.54.236 8.208.688a.75.75 0 01.02 1.451l-3.872 3.877a.75.75 0 01-.02.02L8.28 13.47l-3.96 4.177a.75.75 0 01-1.1.038L2.372 9.61a.75.75 0 01.42-1.352z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
              )}
              <span className={`overflow-hidden transition-[opacity,max-width] duration-300 ease-in-out ${toolbarExpanded ? "max-w-[6rem] opacity-100" : "max-w-0 opacity-0"}`}>Filters</span>
            </button>
            <div className="h-px bg-neutral-200 dark:bg-neutral-700" aria-hidden />
            <button
              type="button"
              onClick={handleToggleImages}
              className={`inline-flex items-center py-3 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap transition-[color,background-color,gap,padding,justify-content] duration-300 ease-in-out ${
                toolbarExpanded ? "justify-start gap-2 px-4" : "justify-center gap-0 px-3"
              }`}
              aria-pressed={showImages}
              aria-label={showImages ? "Hide images (list only)" : "Show images"}
            >
              {showImages ? (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.997 0 9.6.722 13.5 2.252-1.968 1.928-3.96 3.09-6.191 4.241M6.228 6.228 3 3m3.228 3.228 3.228 3.228m3.228 3.228 3.228 3.228M3 3l3.228 3.228m12.772 0L21 21M3 21 21 3" />
                </svg>
              )}
              <span className={`overflow-hidden transition-[opacity,max-width] duration-300 ease-in-out ${toolbarExpanded ? "max-w-[6rem] opacity-100" : "max-w-0 opacity-0"}`}>Images</span>
            </button>
            {showAddLink && isAdmin && (
              <>
                <div className="h-px bg-neutral-200 dark:bg-neutral-700" aria-hidden />
                <Link
                  href="/create"
                  className={`inline-flex items-center py-3 text-sm font-medium whitespace-nowrap bg-toolbar-accent text-toolbar-accent-foreground hover:bg-toolbar-accent-hover transition-[background-color,gap,padding,justify-content] duration-300 ease-in-out ${
                    toolbarExpanded ? "justify-start gap-2 px-4" : "justify-center gap-0 px-3"
                  }`}
                  aria-label="Add Vehicle"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  <span className={`overflow-hidden transition-[opacity,max-width] duration-300 ease-in-out ${toolbarExpanded ? "max-w-[7rem] opacity-100" : "max-w-0 opacity-0"}`}>Add Vehicle</span>
                </Link>
              </>
            )}
            <div className="h-px bg-neutral-200 dark:bg-neutral-700" aria-hidden />
            <button
              type="button"
              onClick={() => setToolbarPinned((p) => !p)}
              className={`inline-flex items-center justify-center py-2 rounded-b-xl px-3 text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-[color,background-color,justify-content] duration-300 ease-in-out ${
                toolbarExpanded ? "justify-end" : ""
              }`}
              aria-label={toolbarExpanded ? "Collapse toolbar" : "Expand toolbar"}
            >
              {toolbarExpanded ? (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 19.5l-7.5-7.5 7.5-7.5m-6 0l-7.5 7.5 7.5 7.5" />
                </svg>
              ) : (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 4.5l7.5 7.5-7.5 7.5m6-15l7.5 7.5-7.5 7.5" />
                </svg>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Page title and main content: left padding when toolbar is visible so title aligns with first item */}
      <div className={!error && vehicles.length > 0 ? "pl-20" : ""}>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="font-semibold text-neutral-900 dark:text-neutral-100 text-[length:var(--text-page-title)]">{title}</h2>
        </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3 text-sm">
          {error} — make sure the backend is running (e.g. <code className="rounded bg-red-100 dark:bg-red-900/50 px-1">dotnet run</code> in backend/VehicleInventory).
        </div>
      )}

      {!error && vehicles.length === 0 && (
        <p className="text-neutral-500 dark:text-neutral-400">No vehicles in inventory yet.</p>
      )}

      {!error && vehicles.length > 0 && filteredVehicles.length === 0 && (
        <p className="text-neutral-500 dark:text-neutral-400">
          No vehicles match your filters. <button type="button" onClick={clearFilters} className="underline hover:no-underline">Clear filters</button>
        </p>
      )}

      {!error && filteredVehicles.length > 0 && (
        <>
          <p className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">
            {hasActiveFilters ? (
              <>Showing {filteredVehicles.length} of {vehicles.length} vehicles</>
            ) : (
              <>{filteredVehicles.length} vehicle{filteredVehicles.length !== 1 ? "s" : ""}</>
            )}
          </p>
          <ul ref={inventoryGridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVehicles.map((v) => (
            <li key={v.id} className="min-h-0 flex">
              <div className="flex flex-col w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm hover:border-neutral-300 dark:hover:border-neutral-600 hover:shadow-lg hover:scale-[1.02] transition-all duration-200 ease-out overflow-hidden">
                <Link
                  href={`/vehicle/${v.id}`}
                  onMouseEnter={() => prefetchVehicle(v.id)}
                  className="flex flex-col flex-1 min-h-0 p-5"
                >
                  {/* Square crop; padding-bottom hack for reliable height on iOS Safari */}
                  {showImages && (
                    <div className="w-full flex-shrink-0 mb-4 rounded-lg bg-neutral-100 dark:bg-neutral-700 overflow-hidden relative" style={{ paddingBottom: "100%" }}>
                      <div className="absolute inset-0">
                        {v.imageUrls?.[0] ? (
                          failedImageUrls.has(v.imageUrls[0]) ? (
                            <span className="flex items-center justify-center w-full h-full text-neutral-400 dark:text-neutral-500 text-sm">No image</span>
                          ) : (
                            <img
                              src={toSameOriginImageUrl(v.imageUrls[0])}
                              alt={`${v.year} ${v.make} ${v.model}`}
                              className="w-full h-full object-cover object-center block"
                              loading="eager"
                              decoding="async"
                              onError={() => setFailedImageUrls((prev) => new Set(prev).add(v.imageUrls![0]))}
                            />
                          )
                        ) : (
                          <span className="flex items-center justify-center w-full h-full text-neutral-400 dark:text-neutral-500 text-sm">No image</span>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-col flex-1 min-h-0">
                    <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-lg line-clamp-2">
                      {v.year} {v.make} {v.model}
                    </h3>
                    <p className="mt-1 text-neutral-600 dark:text-neutral-400 text-sm line-clamp-1">
                      {[v.transmission, v.fuelType, v.drive].filter(Boolean).join(" · ") || "—"}
                    </p>
                    {v.engine && (
                      <p className="mt-0.5 text-neutral-500 dark:text-neutral-500 text-xs line-clamp-1">{v.engine}</p>
                    )}
                    <div className="mt-auto pt-3 flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">{formatPrice(v.price)}</span>
                      <span className="text-neutral-500 dark:text-neutral-400 text-sm">{formatMileage(v.mileage)}</span>
                    </div>
                  </div>
                </Link>
                <div className="flex items-center justify-between gap-1 px-3 py-2 border-t border-neutral-200 dark:border-neutral-700">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => handleShare(e, v)}
                      className="p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
                      aria-label="Share this listing"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleSave(e, v)}
                      className="p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
                      aria-label={isFavorite(v.id) ? "Remove from saved" : "Save to favorites"}
                    >
                      {isFavorite(v.id) ? (
                        <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/vehicle/${v.id}/edit`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
                        aria-label="Edit this vehicle"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, v)}
                        disabled={deletingId === v.id}
                        className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Delete this vehicle"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
          </ul>
          {/* Toast for list Share / Save */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-lg px-4 py-3 text-sm font-medium text-neutral-800 dark:text-neutral-100 toast-notification"
            >
              {toastMessage}
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}
