"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion } from "framer-motion";
import { VehicleDto } from "../models/Vehicle";
import {
  getVehicles,
  prefetchVehicle,
  deleteVehicle,
  VEHICLE_SAVE_COUNT_EVENT,
  VEHICLE_VIEW_COUNT_EVENT,
  type VehicleSaveCountDetail,
  type VehicleViewCountDetail,
} from "../lib/vehicleApi";
import { toSameOriginImageUrl } from "../lib/imageUrl";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { useFavorites } from "./FavoritesProvider";
import {
  TRANSMISSION_OPTIONS,
  FUEL_OPTIONS,
  DRIVE_OPTIONS,
  TITLE_OPTIONS,
} from "../data/vehicleFieldOptions";
import ListedPriceWithDocFee from "./ListedPriceWithDocFee";
import { useDocumentationFee } from "../hooks/useDocumentationFee";

const listVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const } },
};

type VehicleListProps = {
  /** When false, hides the "Add Vehicle" link (e.g. when used on the create page). When true, the link is only shown when an admin is logged in. Default true. */
  showAddLink?: boolean;
  /** When true, fetches with includeArchived and shows only archived (sold) vehicles. */
  archivedOnly?: boolean;
};

const IMAGE_TOGGLE_STORAGE_KEY = "broadway-auto-list-show-images";
const PAGE_SIZE_OPTIONS = [6, 9, 12, 18, 24] as const;
const DEFAULT_ITEMS_PER_PAGE = 12;
const CYCLE_INITIAL_DELAY_MS = 1200;
const CYCLE_INTERVAL_MS = 1500;
const CYCLE_CROSSFADE_DURATION_MS = 350;

export type VehicleFilters = {
  make: string;
  model: string;
  yearMin: string;
  yearMax: string;
  priceMin: string;
  priceMax: string;
  mileageMin: string;
  mileageMax: string;
  horsepowerMin: string;
  horsepowerMax: string;
  torqueMin: string;
  torqueMax: string;
  mpgCombinedMin: string;
  mpgCombinedMax: string;
  transmission: string[];
  fuelType: string[];
  drive: string[];
  title: string[];
  cylinders: string[];
  doors: string;
  seats: string;
  /** Exterior paint / finish — OR match, case-insensitive (values from current inventory). */
  exterior: string[];
  /** Interior upholstery / trim — OR match, case-insensitive. */
  interior: string[];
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
  horsepowerMin: "",
  horsepowerMax: "",
  torqueMin: "",
  torqueMax: "",
  mpgCombinedMin: "",
  mpgCombinedMax: "",
  transmission: [],
  fuelType: [],
  drive: [],
  title: [],
  cylinders: [],
  doors: "",
  seats: "",
  exterior: [],
  interior: [],
};

/** Cylinder counts to always show in filters (merged with values present in inventory). */
const STANDARD_CYLINDER_OPTIONS = ["0", "2", "3", "4", "5", "6", "8", "10", "12"];

/** Full scroll lists for doors/seat pickers (0…max), merged with inventory + current filter. */
const DOOR_PICKER_MAX = 12;
const SEAT_PICKER_MAX = 20;

/** Non-negative door/seat count for text fields; normalizes to canonical string (no leading zeros). */
function normalizeDoorSeatInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 2);
  if (digits === "") return "";
  const n = parseInt(digits, 10);
  if (!Number.isFinite(n) || n < 0) return "";
  return String(n);
}

/** Normalize color strings for comparison (trim, lowercase, collapse spaces). */
function normalizeColorKey(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Unique exterior/interior labels from inventory; merge case/whitespace variants. */
function uniqueColorLabels(vehicles: VehicleDto[], field: "exterior" | "interior"): string[] {
  const map = new Map<string, string>();
  for (const v of vehicles) {
    const raw = field === "exterior" ? v.exterior : v.interior;
    const t = raw?.trim();
    if (!t) continue;
    const key = normalizeColorKey(t);
    if (!map.has(key)) map.set(key, t);
  }
  return [...map.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

const DEFAULT_YEAR_MIN = "1900";

function getCurrentYearString(): string {
  return String(new Date().getFullYear());
}

/** Neutral year span: 1900 through the current calendar year (shown by default & after Clear). */
function getDefaultFilters(): VehicleFilters {
  return {
    ...emptyFilters,
    yearMin: DEFAULT_YEAR_MIN,
    yearMax: getCurrentYearString(),
  };
}

function isYearRangeAtDefault(f: VehicleFilters): boolean {
  return f.yearMin === DEFAULT_YEAR_MIN && f.yearMax === getCurrentYearString();
}

/** Years for native select / mobile wheel picker (newest first). */
function buildYearPickerOptions(maxYear: number): number[] {
  const out: number[] = [];
  for (let y = maxYear; y >= 1900; y--) out.push(y);
  return out;
}

function applyYearFilterChange(prev: VehicleFilters, key: "yearMin" | "yearMax", value: string): VehicleFilters {
  let yearMin = key === "yearMin" ? value : prev.yearMin;
  let yearMax = key === "yearMax" ? value : prev.yearMax;
  const minY = parseInt(yearMin, 10);
  const maxY = parseInt(yearMax, 10);
  if (!Number.isNaN(minY) && !Number.isNaN(maxY) && minY > maxY) {
    if (key === "yearMin") yearMax = yearMin;
    else yearMin = yearMax;
  }
  return { ...prev, yearMin, yearMax };
}

/** Strip non-digits; empty allowed. Enforces non-negative integers in the filter state. */
function sanitizeNonNegativeIntInput(raw: string, maxLen = 10): string {
  return raw.replace(/\D/g, "").slice(0, maxLen);
}

type NonNegativeMinKey =
  | "priceMin"
  | "mileageMin"
  | "horsepowerMin"
  | "torqueMin"
  | "mpgCombinedMin";
type NonNegativeMaxKey =
  | "priceMax"
  | "mileageMax"
  | "horsepowerMax"
  | "torqueMax"
  | "mpgCombinedMax";

function applyNonNegativeRangePair(
  prev: VehicleFilters,
  minKey: NonNegativeMinKey,
  maxKey: NonNegativeMaxKey,
  which: "min" | "max",
  rawValue: string
): VehicleFilters {
  const value = sanitizeNonNegativeIntInput(rawValue);
  const next = { ...prev, [which === "min" ? minKey : maxKey]: value };
  const minStr = next[minKey];
  const maxStr = next[maxKey];
  if (minStr === "" || maxStr === "") return next;
  const minV = parseInt(minStr, 10);
  const maxV = parseInt(maxStr, 10);
  if (Number.isNaN(minV) || Number.isNaN(maxV)) return next;
  if (minV > maxV) {
    if (which === "min") return { ...next, [maxKey]: minStr };
    return { ...next, [minKey]: maxStr };
  }
  return next;
}

function countActiveFilters(f: VehicleFilters): number {
  let n = 0;
  if (f.make) n++;
  if (f.model) n++;
  if (!isYearRangeAtDefault(f)) n++;
  if (f.priceMin || f.priceMax) n++;
  if (f.mileageMin || f.mileageMax) n++;
  if (f.horsepowerMin || f.horsepowerMax) n++;
  if (f.torqueMin || f.torqueMax) n++;
  if (f.mpgCombinedMin || f.mpgCombinedMax) n++;
  n +=
    f.transmission.length +
    f.fuelType.length +
    f.drive.length +
    f.title.length +
    f.cylinders.length +
    f.exterior.length +
    f.interior.length;
  if (f.doors) n++;
  if (f.seats) n++;
  return n;
}

const filterFieldClass =
  "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary/40";

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-all duration-150 ${
        active
          ? "border-primary bg-primary/15 text-primary ring-1 ring-primary/30"
          : "border-border bg-surface text-foreground hover:border-muted hover:bg-surface-hover"
      }`}
    >
      {children}
    </button>
  );
}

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
      if (!Number.isNaN(min) && min >= 0 && v.price < min) return false;
    }
    if (f.priceMax) {
      const max = parseInt(f.priceMax, 10);
      if (!Number.isNaN(max) && max >= 0 && v.price > max) return false;
    }
    if (f.mileageMin) {
      const min = parseInt(f.mileageMin, 10);
      if (!Number.isNaN(min) && min >= 0 && v.mileage < min) return false;
    }
    if (f.mileageMax) {
      const max = parseInt(f.mileageMax, 10);
      if (!Number.isNaN(max) && max >= 0 && v.mileage > max) return false;
    }
    if (f.horsepowerMin) {
      const min = parseInt(f.horsepowerMin, 10);
      if (!Number.isNaN(min) && min >= 0 && v.horsepower < min) return false;
    }
    if (f.horsepowerMax) {
      const max = parseInt(f.horsepowerMax, 10);
      if (!Number.isNaN(max) && max >= 0 && v.horsepower > max) return false;
    }
    if (f.torqueMin) {
      const min = parseInt(f.torqueMin, 10);
      if (!Number.isNaN(min) && min >= 0 && v.torque < min) return false;
    }
    if (f.torqueMax) {
      const max = parseInt(f.torqueMax, 10);
      if (!Number.isNaN(max) && max >= 0 && v.torque > max) return false;
    }
    if (f.mpgCombinedMin) {
      const min = parseInt(f.mpgCombinedMin, 10);
      if (!Number.isNaN(min) && min >= 0 && v.mpgCombined < min) return false;
    }
    if (f.mpgCombinedMax) {
      const max = parseInt(f.mpgCombinedMax, 10);
      if (!Number.isNaN(max) && max >= 0 && v.mpgCombined > max) return false;
    }
    if (f.transmission.length > 0 && !f.transmission.includes(v.transmission)) return false;
    if (f.fuelType.length > 0 && !f.fuelType.includes(v.fuelType)) return false;
    if (f.drive.length > 0 && !f.drive.includes(v.drive)) return false;
    if (f.title.length > 0) {
      const vt = v.title?.trim();
      if (!vt || !f.title.includes(vt)) return false;
    }
    if (f.cylinders.length > 0 && !f.cylinders.includes(String(v.cylinders))) return false;
    if (f.exterior.length > 0) {
      const ve = normalizeColorKey(v.exterior ?? "");
      if (!ve || !f.exterior.some((pick) => normalizeColorKey(pick) === ve)) return false;
    }
    if (f.interior.length > 0) {
      const vi = normalizeColorKey(v.interior ?? "");
      if (!vi || !f.interior.some((pick) => normalizeColorKey(pick) === vi)) return false;
    }
    if (f.doors && String(v.doors) !== f.doors) return false;
    if (f.seats && String(v.seats) !== f.seats) return false;
    return true;
  });
}

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatViewCountLabel(v: VehicleDto): string {
  const views = v.viewCount ?? 0;
  return `${views.toLocaleString()} view${views === 1 ? "" : "s"}`;
}

function formatSaveCountLabel(v: VehicleDto): string {
  const saves = v.saveCount ?? 0;
  return `${saves.toLocaleString()} ${saves === 1 ? "person" : "people"} saved`;
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

function formatSaleDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { dateStyle: "medium" });
}

function hasSaleDetails(v: VehicleDto): boolean {
  return (
    v.soldPrice != null ||
    Boolean(v.soldTo?.trim()) ||
    Boolean(v.soldDate) ||
    Boolean(v.soldComments?.trim())
  );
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

export default function VehicleList({ showAddLink = true, archivedOnly = false }: VehicleListProps) {
  const { isAdmin } = useAuth();
  const { toggleFavorite, isFavorite } = useFavorites();
  const documentationFee = useDocumentationFee();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showImages, setShowImages] = useState(true);
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(new Set());
  const [loadedImageUrls, setLoadedImageUrls] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<VehicleFilters>(() => getDefaultFilters());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterPanelSections, setFilterPanelSections] = useState({
    vehicle: true,
    ranges: true,
    specs: true,
    colors: true,
    performance: true,
  });
  const [toolbarHover, setToolbarHover] = useState(false);
  const [toolbarPinned, setToolbarPinned] = useState(false);
  const [toolbarTop, setToolbarTop] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [hoveredVehicleId, setHoveredVehicleId] = useState<string | null>(null);
  const [centeredVehicleId, setCenteredVehicleId] = useState<string | null>(null);
  const [tappedVehicleId, setTappedVehicleId] = useState<string | null>(null);
  const [cycleIndex, setCycleIndex] = useState(0);
  const [previousCycleIndex, setPreviousCycleIndex] = useState(0);
  const [crossfadeStep, setCrossfadeStep] = useState<0 | 1>(0);
  const [isHoverCapable, setIsHoverCapable] = useState(true);
  const activeVehicleId = isHoverCapable
    ? hoveredVehicleId
    : (tappedVehicleId ?? centeredVehicleId);
  const cycleImageUrlsRef = useRef<string[]>([]);
  const loadedImageUrlsRef = useRef<Set<string>>(new Set());
  const failedImageUrlsRef = useRef<Set<string>>(new Set());
  const previousCenteredIdRef = useRef<string | null>(null);
  const inventoryGridRef = useRef<HTMLUListElement>(null);
  const toolbarExpanded = toolbarHover || toolbarPinned;

  const resetCycleState = useCallback(() => {
    setCycleIndex(0);
    setPreviousCycleIndex(0);
    setCrossfadeStep(0);
  }, []);

  const markImageLoaded = useCallback((url: string) => {
    loadedImageUrlsRef.current.add(url);
    setLoadedImageUrls((prev) => (prev.has(url) ? prev : new Set(prev).add(url)));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover)");
    setIsHoverCapable(mq.matches);
    const handler = () => setIsHoverCapable(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    failedImageUrlsRef.current = new Set(failedImageUrls);
  }, [failedImageUrls]);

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
    if (!toggleFavorite(v.id)) {
      showToast("Could not save — enable storage for this site.");
      return;
    }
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
    setIsLoading(true);
    getVehicles(archivedOnly)
      .then((data) => {
        const list = archivedOnly ? data.filter((v) => v.isArchived) : data;
        setVehicles(list);
        setIsLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load vehicles");
        setIsLoading(false);
      });
  }, [archivedOnly]);

  useEffect(() => {
    const onSaveCount = (e: Event) => {
      const d = (e as CustomEvent<VehicleSaveCountDetail>).detail;
      if (!d?.vehicleId) return;
      setVehicles((prev) =>
        prev.map((x) => (x.id === d.vehicleId ? { ...x, saveCount: d.saveCount } : x))
      );
    };
    const onViewCount = (e: Event) => {
      const d = (e as CustomEvent<VehicleViewCountDetail>).detail;
      if (!d?.vehicleId) return;
      setVehicles((prev) =>
        prev.map((x) => (x.id === d.vehicleId ? { ...x, viewCount: d.viewCount } : x))
      );
    };
    window.addEventListener(VEHICLE_SAVE_COUNT_EVENT, onSaveCount);
    window.addEventListener(VEHICLE_VIEW_COUNT_EVENT, onViewCount);
    return () => {
      window.removeEventListener(VEHICLE_SAVE_COUNT_EVENT, onSaveCount);
      window.removeEventListener(VEHICLE_VIEW_COUNT_EVENT, onViewCount);
    };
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

  useEffect(() => {
    if (!filtersOpen) {
      setToolbarPinned(false);
      setToolbarHover(false);
    }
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
    const fromInventory = [...new Set(vehicles.map((v) => v.cylinders).filter((n) => n != null && n >= 0))].map(String);
    const cylinders = [...new Set([...STANDARD_CYLINDER_OPTIONS, ...fromInventory])].sort(
      (a, b) => parseInt(a, 10) - parseInt(b, 10)
    );
    const exteriorColors = uniqueColorLabels(vehicles, "exterior");
    const interiorColors = uniqueColorLabels(vehicles, "interior");
    return { makes, modelsByMake, cylinders, exteriorColors, interiorColors };
  }, [vehicles]);

  const doorPickerOptions = useMemo(() => {
    const base = Array.from({ length: DOOR_PICKER_MAX + 1 }, (_, i) => i);
    const fromInv = vehicles
      .map((v) => v.doors)
      .filter((n): n is number => n != null && n >= 0 && n <= 99);
    const typed = parseInt(filters.doors, 10);
    const extra = !Number.isNaN(typed) && typed >= 0 ? [typed] : [];
    return [...new Set([...base, ...fromInv, ...extra])].sort((a, b) => a - b);
  }, [vehicles, filters.doors]);

  const seatPickerOptions = useMemo(() => {
    const base = Array.from({ length: SEAT_PICKER_MAX + 1 }, (_, i) => i);
    const fromInv = vehicles
      .map((v) => v.seats)
      .filter((n): n is number => n != null && n >= 0 && n <= 99);
    const typed = parseInt(filters.seats, 10);
    const extra = !Number.isNaN(typed) && typed >= 0 ? [typed] : [];
    return [...new Set([...base, ...fromInv, ...extra])].sort((a, b) => a - b);
  }, [vehicles, filters.seats]);

  const filteredVehicles = useMemo(() => filterVehicles(vehicles, filters), [vehicles, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / itemsPerPage));
  const paginatedVehicles = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredVehicles.slice(start, start + itemsPerPage);
  }, [filteredVehicles, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  useEffect(() => {
    setCurrentPage((p) => Math.min(p, Math.max(1, totalPages)));
  }, [itemsPerPage, totalPages]);

  // On non-hover (e.g. mobile): the "focused" card is the one whose center is closest to the viewport center. Intersection Observer + window scroll/resize only (no body/doc listeners or timer) to avoid affecting navigation or scroll position.
  useEffect(() => {
    if (isHoverCapable) return;
    const grid = inventoryGridRef.current;
    if (!grid) return;
    const cards = grid.querySelectorAll<HTMLElement>("[data-vehicle-id]");
    if (cards.length === 0) return;

    const updateCentered = () => {
      const gridEl = inventoryGridRef.current;
      if (!gridEl) return;
      const cardList = gridEl.querySelectorAll<HTMLElement>("[data-vehicle-id]");
      if (cardList.length === 0) return;
      const vw = window.innerWidth / 2;
      const vh = window.innerHeight / 2;
      let bestId: string | null = null;
      let bestDist = Infinity;
      cardList.forEach((el) => {
        const id = el.getAttribute("data-vehicle-id");
        if (!id) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = (cx - vw) ** 2 + (cy - vh) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestId = id;
        }
      });
      if (bestId !== previousCenteredIdRef.current) {
        previousCenteredIdRef.current = bestId;
        resetCycleState();
      }
      setCenteredVehicleId(bestId);
      setTappedVehicleId((t) => (t !== null && t !== bestId ? null : t));
    };

    let rafId = 0;
    const onScrollOrResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateCentered();
      });
    };

    const opts = { passive: true as const };
    const observer = new IntersectionObserver(onScrollOrResize, { root: null, rootMargin: "0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    cards.forEach((el) => observer.observe(el));
    window.addEventListener("scroll", onScrollOrResize, opts);
    window.addEventListener("resize", onScrollOrResize, opts);

    updateCentered();

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [isHoverCapable, paginatedVehicles.length, resetCycleState]);

  useEffect(() => {
    if (!activeVehicleId) return;
    const v = paginatedVehicles.find((x) => x.id === activeVehicleId);
    const urls = v?.imageUrls ?? [];
    cycleImageUrlsRef.current = urls;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const advanceWhenNextReady = () => {
      const urlList = cycleImageUrlsRef.current;
      const validUrls = urlList.filter(
        (u) => loadedImageUrlsRef.current.has(u) && !failedImageUrlsRef.current.has(u)
      );
      if (validUrls.length <= 1) return;
      setCycleIndex((i) => {
        const next = (i + 1) % validUrls.length;
        setPreviousCycleIndex(i);
        setCrossfadeStep(0);
        return next;
      });
    };
    const initialTimeout = setTimeout(() => {
      advanceWhenNextReady();
      intervalId = setInterval(advanceWhenNextReady, CYCLE_INTERVAL_MS);
    }, CYCLE_INITIAL_DELAY_MS);
    return () => {
      clearTimeout(initialTimeout);
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeVehicleId, paginatedVehicles]);

  useEffect(() => {
    if (activeVehicleId && previousCycleIndex !== cycleIndex && crossfadeStep === 0) {
      const raf = requestAnimationFrame(() => setCrossfadeStep(1));
      return () => cancelAnimationFrame(raf);
    }
  }, [activeVehicleId, previousCycleIndex, cycleIndex, crossfadeStep]);

  useEffect(() => {
    if (crossfadeStep !== 1) return;
    const t = setTimeout(() => {
      setPreviousCycleIndex(cycleIndex);
      setCrossfadeStep(0);
    }, CYCLE_CROSSFADE_DURATION_MS);
    return () => clearTimeout(t);
  }, [crossfadeStep, cycleIndex]);

  // Prefetch all images for the current page; track loaded/failed so we only cycle to images that are ready
  useEffect(() => {
    paginatedVehicles.forEach((v) => {
      (v.imageUrls ?? []).forEach((url) => {
        const src = toSameOriginImageUrl(url);
        if (!src) return;
        const img = new Image();
        img.onload = () => markImageLoaded(url);
        img.onerror = () => {
          setFailedImageUrls((prev) => new Set(prev).add(url));
        };
        img.src = src;
      });
    });
  }, [paginatedVehicles, markImageLoaded]);

  useLayoutEffect(() => {
    if (paginatedVehicles.length === 0) {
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
  }, [paginatedVehicles.length, updateToolbarPosition]);

  const yearInputMax = new Date().getFullYear();
  const yearPickerOptions = useMemo(() => buildYearPickerOptions(yearInputMax), [yearInputMax]);

  const hasActiveFilters = useMemo(
    () =>
      filters.make !== "" ||
      filters.model !== "" ||
      !isYearRangeAtDefault(filters) ||
      filters.priceMin !== "" ||
      filters.priceMax !== "" ||
      filters.mileageMin !== "" ||
      filters.mileageMax !== "" ||
      filters.horsepowerMin !== "" ||
      filters.horsepowerMax !== "" ||
      filters.torqueMin !== "" ||
      filters.torqueMax !== "" ||
      filters.mpgCombinedMin !== "" ||
      filters.mpgCombinedMax !== "" ||
      filters.transmission.length > 0 ||
      filters.fuelType.length > 0 ||
      filters.drive.length > 0 ||
      filters.title.length > 0 ||
      filters.cylinders.length > 0 ||
      filters.exterior.length > 0 ||
      filters.interior.length > 0 ||
      filters.doors !== "" ||
      filters.seats !== "",
    [filters]
  );

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  const updateFilter = <K extends keyof VehicleFilters>(key: K, value: VehicleFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const toggleArrayFilter = (
    key: "transmission" | "fuelType" | "drive" | "title" | "cylinders" | "exterior" | "interior",
    value: string
  ) => {
    setFilters((prev) => {
      const arr = prev[key];
      const next = arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value];
      return { ...prev, [key]: next };
    });
  };

  const clearFilters = () => setFilters(getDefaultFilters());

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
      {/* Backdrop */}
      {!error && vehicles.length > 0 && filtersOpen && (
        <button
          type="button"
          onClick={() => setFiltersOpen(false)}
          className="fixed inset-0 z-30 bg-foreground/35 backdrop-blur-sm"
          aria-label="Close filters"
        />
      )}

      {/* Filter drawer */}
      {!error && vehicles.length > 0 && (
        <aside
          className="fixed left-0 top-0 bottom-0 z-40 overflow-hidden transition-[width] duration-300 ease-out"
          style={{ width: filtersOpen ? "min(100vw - 0.5rem, 420px)" : 0 }}
          aria-hidden={!filtersOpen}
        >
          <div
            className="h-full w-[min(100vw-0.5rem,420px)] max-w-[100vw] border-r border-border bg-card/98 backdrop-blur-md shadow-2xl flex flex-col"
            style={{ boxShadow: "4px 0 24px -4px rgb(0 0 0 / 0.12)" }}
          >
            {/* Accent edge */}
            <div
              className="absolute right-0 top-0 bottom-0 w-px bg-gradient-to-b from-neon-pink via-electric-cyan to-neon-violet opacity-80 pointer-events-none"
              aria-hidden
            />
            <div className="flex items-start justify-between gap-3 shrink-0 px-4 pt-4 pb-3 border-b border-border bg-card/80">
              <div>
                <h2 className="font-heading text-base font-semibold text-foreground tracking-tight">Filter inventory</h2>
                <p className="text-xs text-muted mt-0.5">
                  {activeFilterCount > 0 ? (
                    <>
                      <span className="text-primary font-medium">{activeFilterCount}</span> active
                      {hasActiveFilters && vehicles.length !== filteredVehicles.length ? (
                        <> · {filteredVehicles.length} match</>
                      ) : null}
                    </>
                  ) : (
                    "Narrow results by vehicle details"
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="shrink-0 p-2 rounded-xl text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
                aria-label="Close filters"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain">
              <div className="p-4 space-y-3">
                {/* Vehicle */}
                <div className="rounded-xl border border-border bg-surface/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFilterPanelSections((s) => ({ ...s, vehicle: !s.vehicle }))}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-hover/60 transition-colors"
                  >
                    <span className="text-sm font-semibold text-foreground">Vehicle</span>
                    <svg
                      className={`w-4 h-4 shrink-0 text-muted transition-transform duration-200 ${filterPanelSections.vehicle ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {filterPanelSections.vehicle && (
                    <div className="px-3 pb-3 pt-0 space-y-3 border-t border-border/80">
                      <div className="grid grid-cols-1 gap-3 pt-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">Make</label>
                          <select
                            value={filters.make}
                            onChange={(e) => {
                              updateFilter("make", e.target.value);
                              updateFilter("model", "");
                            }}
                            className={filterFieldClass}
                          >
                            <option value="">Any make</option>
                            {unique.makes.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">Model</label>
                          <select
                            value={filters.model}
                            onChange={(e) => updateFilter("model", e.target.value)}
                            disabled={!filters.make}
                            className={`${filterFieldClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <option value="">{filters.make ? "Any model" : "Select make first"}</option>
                            {(filters.make ? unique.modelsByMake.get(filters.make) ?? [] : []).map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                            Year range
                          </label>
                          <p className="text-[10px] text-muted mb-2 leading-snug">
                            Pick from scrollable lists—on phones this opens the native year picker.
                          </p>
                          <div className="flex gap-2 items-end">
                            <div className="flex-1 min-w-0">
                              <label
                                htmlFor="filter-year-min"
                                className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted"
                              >
                                From
                              </label>
                              <select
                                id="filter-year-min"
                                value={filters.yearMin}
                                onChange={(e) =>
                                  setFilters((prev) => applyYearFilterChange(prev, "yearMin", e.target.value))
                                }
                                className={filterFieldClass}
                              >
                                {yearPickerOptions.map((y) => (
                                  <option key={`min-${y}`} value={String(y)}>
                                    {y}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <span className="text-muted text-sm shrink-0 pb-2.5" aria-hidden>
                              –
                            </span>
                            <div className="flex-1 min-w-0">
                              <label
                                htmlFor="filter-year-max"
                                className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted"
                              >
                                To
                              </label>
                              <select
                                id="filter-year-max"
                                value={filters.yearMax}
                                onChange={(e) =>
                                  setFilters((prev) => applyYearFilterChange(prev, "yearMax", e.target.value))
                                }
                                className={filterFieldClass}
                              >
                                {yearPickerOptions.map((y) => (
                                  <option key={`max-${y}`} value={String(y)}>
                                    {y}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Price & mileage */}
                <div className="rounded-xl border border-border bg-surface/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFilterPanelSections((s) => ({ ...s, ranges: !s.ranges }))}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-hover/60 transition-colors"
                  >
                    <span className="text-sm font-semibold text-foreground">Price & mileage</span>
                    <svg
                      className={`w-4 h-4 shrink-0 text-muted transition-transform duration-200 ${filterPanelSections.ranges ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {filterPanelSections.ranges && (
                    <div className="px-3 pb-3 pt-0 space-y-3 border-t border-border/80">
                      <div className="pt-3 space-y-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                            Price (USD)
                          </label>
                          <p className="text-[10px] text-muted mb-2 leading-snug">
                            Whole dollars only, 0 or greater. Min cannot exceed max.
                          </p>
                          <div className="flex gap-2 items-center">
                            <div className="relative flex-1">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none select-none">
                                $
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                autoComplete="off"
                                placeholder="Min"
                                value={filters.priceMin}
                                onChange={(e) =>
                                  setFilters((prev) =>
                                    applyNonNegativeRangePair(prev, "priceMin", "priceMax", "min", e.target.value)
                                  )
                                }
                                className={`${filterFieldClass} pl-7`}
                                aria-label="Minimum price in dollars"
                              />
                            </div>
                            <span className="text-muted text-sm shrink-0">–</span>
                            <div className="relative flex-1">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none select-none">
                                $
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                autoComplete="off"
                                placeholder="Max"
                                value={filters.priceMax}
                                onChange={(e) =>
                                  setFilters((prev) =>
                                    applyNonNegativeRangePair(prev, "priceMin", "priceMax", "max", e.target.value)
                                  )
                                }
                                className={`${filterFieldClass} pl-7`}
                                aria-label="Maximum price in dollars"
                              />
                            </div>
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                            Mileage
                          </label>
                          <p className="text-[10px] text-muted mb-2 leading-snug">
                            Whole miles, 0 or greater. Min cannot exceed max.
                          </p>
                          <div className="flex gap-2 items-center">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Min mi"
                              value={filters.mileageMin}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(prev, "mileageMin", "mileageMax", "min", e.target.value)
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Minimum mileage"
                            />
                            <span className="text-muted text-sm shrink-0">–</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Max mi"
                              value={filters.mileageMax}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(prev, "mileageMin", "mileageMax", "max", e.target.value)
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Maximum mileage"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Drivetrain & cabin */}
                <div className="rounded-xl border border-border bg-surface/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFilterPanelSections((s) => ({ ...s, specs: !s.specs }))}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-hover/60 transition-colors"
                  >
                    <span className="text-sm font-semibold text-foreground">Powertrain, title & cabin</span>
                    <svg
                      className={`w-4 h-4 shrink-0 text-muted transition-transform duration-200 ${filterPanelSections.specs ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {filterPanelSections.specs && (
                    <div className="px-3 pb-3 pt-0 space-y-4 border-t border-border/80">
                      <div className="pt-3 space-y-4">
                        <div>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                            Transmission
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {TRANSMISSION_OPTIONS.map((t) => (
                              <FilterChip
                                key={t}
                                active={filters.transmission.includes(t)}
                                onClick={() => toggleArrayFilter("transmission", t)}
                              >
                                {t}
                              </FilterChip>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Fuel type</p>
                          <div className="flex flex-wrap gap-2">
                            {FUEL_OPTIONS.map((ft) => (
                              <FilterChip
                                key={ft}
                                active={filters.fuelType.includes(ft)}
                                onClick={() => toggleArrayFilter("fuelType", ft)}
                              >
                                {ft}
                              </FilterChip>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Drive</p>
                          <div className="flex flex-wrap gap-2">
                            {DRIVE_OPTIONS.map((d) => (
                              <FilterChip
                                key={d}
                                active={filters.drive.includes(d)}
                                onClick={() => toggleArrayFilter("drive", d)}
                              >
                                {d}
                              </FilterChip>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Title</p>
                          <p className="text-[10px] text-muted mb-2 leading-snug">
                            Matches vehicles with this title status (same options as the edit form).
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {TITLE_OPTIONS.map((t) => (
                              <FilterChip
                                key={t}
                                active={filters.title.includes(t)}
                                onClick={() => toggleArrayFilter("title", t)}
                              >
                                {t}
                              </FilterChip>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Cylinders</p>
                          <div className="flex flex-wrap gap-2">
                            {unique.cylinders.map((c) => (
                              <FilterChip
                                key={c}
                                active={filters.cylinders.includes(c)}
                                onClick={() => toggleArrayFilter("cylinders", c)}
                              >
                                {c}
                              </FilterChip>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Doors
                            </span>
                            <p className="text-[10px] text-muted mb-2 leading-snug">
                              Non-negative count. Use the scroll list (native picker on phones) or type a number.
                            </p>
                            <label htmlFor="filter-doors-select" className="sr-only">
                              Doors — choose from list
                            </label>
                            <select
                              id="filter-doors-select"
                              value={filters.doors}
                              onChange={(e) => updateFilter("doors", e.target.value)}
                              className={filterFieldClass}
                            >
                              <option value="">Any</option>
                              {doorPickerOptions.map((n) => (
                                <option key={n} value={String(n)}>
                                  {n}
                                </option>
                              ))}
                            </select>
                            <label
                              htmlFor="filter-doors-input"
                              className="mt-2 mb-1 block text-[10px] font-medium text-muted"
                            >
                              Or type count
                            </label>
                            <input
                              id="filter-doors-input"
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="e.g. 4"
                              value={filters.doors}
                              onChange={(e) => updateFilter("doors", normalizeDoorSeatInput(e.target.value))}
                              className={filterFieldClass}
                              aria-label="Doors — type count"
                            />
                          </div>
                          <div>
                            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Seats
                            </span>
                            <p className="text-[10px] text-muted mb-2 leading-snug">
                              Non-negative count. Use the scroll list (native picker on phones) or type a number.
                            </p>
                            <label htmlFor="filter-seats-select" className="sr-only">
                              Seats — choose from list
                            </label>
                            <select
                              id="filter-seats-select"
                              value={filters.seats}
                              onChange={(e) => updateFilter("seats", e.target.value)}
                              className={filterFieldClass}
                            >
                              <option value="">Any</option>
                              {seatPickerOptions.map((n) => (
                                <option key={n} value={String(n)}>
                                  {n}
                                </option>
                              ))}
                            </select>
                            <label
                              htmlFor="filter-seats-input"
                              className="mt-2 mb-1 block text-[10px] font-medium text-muted"
                            >
                              Or type count
                            </label>
                            <input
                              id="filter-seats-input"
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="e.g. 5"
                              value={filters.seats}
                              onChange={(e) => updateFilter("seats", normalizeDoorSeatInput(e.target.value))}
                              className={filterFieldClass}
                              aria-label="Seats — type count"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Colors */}
                <div className="rounded-xl border border-border bg-surface/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFilterPanelSections((s) => ({ ...s, colors: !s.colors }))}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-hover/60 transition-colors"
                  >
                    <span className="text-sm font-semibold text-foreground">Colors</span>
                    <svg
                      className={`w-4 h-4 shrink-0 text-muted transition-transform duration-200 ${filterPanelSections.colors ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {filterPanelSections.colors && (
                    <div className="px-3 pb-3 pt-0 space-y-4 border-t border-border/80">
                      <div className="pt-3 space-y-4">
                        <p className="text-[10px] text-muted leading-snug">
                          Choose one or more colors per row. Matching ignores case. Options come from vehicles in this
                          list (same fields as <span className="font-medium text-foreground/90">Body & interior</span>{" "}
                          on the edit form).
                        </p>
                        {unique.exteriorColors.length > 0 ? (
                          <div>
                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Exterior
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {unique.exteriorColors.map((c) => (
                                <FilterChip
                                  key={normalizeColorKey(c)}
                                  active={filters.exterior.some((p) => normalizeColorKey(p) === normalizeColorKey(c))}
                                  onClick={() => toggleArrayFilter("exterior", c)}
                                >
                                  {c}
                                </FilterChip>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-muted">No exterior colors in the current inventory.</p>
                        )}
                        {unique.interiorColors.length > 0 ? (
                          <div>
                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Interior
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {unique.interiorColors.map((c) => (
                                <FilterChip
                                  key={normalizeColorKey(c)}
                                  active={filters.interior.some((p) => normalizeColorKey(p) === normalizeColorKey(c))}
                                  onClick={() => toggleArrayFilter("interior", c)}
                                >
                                  {c}
                                </FilterChip>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-muted">No interior colors in the current inventory.</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Performance */}
                <div className="rounded-xl border border-border bg-surface/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFilterPanelSections((s) => ({ ...s, performance: !s.performance }))}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-hover/60 transition-colors"
                  >
                    <span className="text-sm font-semibold text-foreground">Performance & efficiency</span>
                    <svg
                      className={`w-4 h-4 shrink-0 text-muted transition-transform duration-200 ${filterPanelSections.performance ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {filterPanelSections.performance && (
                    <div className="px-3 pb-3 pt-0 space-y-3 border-t border-border/80">
                      <div className="pt-3 space-y-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                            Horsepower
                          </label>
                          <p className="text-[10px] text-muted mb-2 leading-snug">
                            Non-negative whole numbers. Min cannot exceed max.
                          </p>
                          <div className="flex gap-2 items-center">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Min HP"
                              value={filters.horsepowerMin}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(prev, "horsepowerMin", "horsepowerMax", "min", e.target.value)
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Minimum horsepower"
                            />
                            <span className="text-muted text-sm shrink-0">–</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Max HP"
                              value={filters.horsepowerMax}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(prev, "horsepowerMin", "horsepowerMax", "max", e.target.value)
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Maximum horsepower"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                            Torque (lb-ft)
                          </label>
                          <p className="text-[10px] text-muted mb-2 leading-snug">
                            Non-negative whole numbers. Min cannot exceed max.
                          </p>
                          <div className="flex gap-2 items-center">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Min"
                              value={filters.torqueMin}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(prev, "torqueMin", "torqueMax", "min", e.target.value)
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Minimum torque"
                            />
                            <span className="text-muted text-sm shrink-0">–</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Max"
                              value={filters.torqueMax}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(prev, "torqueMin", "torqueMax", "max", e.target.value)
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Maximum torque"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                            MPG combined
                          </label>
                          <p className="text-[10px] text-muted mb-2 leading-snug">
                            Non-negative whole numbers (matches combined MPG on listings). Min cannot exceed max.
                          </p>
                          <div className="flex gap-2 items-center">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Min MPG"
                              value={filters.mpgCombinedMin}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(
                                    prev,
                                    "mpgCombinedMin",
                                    "mpgCombinedMax",
                                    "min",
                                    e.target.value
                                  )
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Minimum combined MPG"
                            />
                            <span className="text-muted text-sm shrink-0">–</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              placeholder="Max MPG"
                              value={filters.mpgCombinedMax}
                              onChange={(e) =>
                                setFilters((prev) =>
                                  applyNonNegativeRangePair(
                                    prev,
                                    "mpgCombinedMin",
                                    "mpgCombinedMax",
                                    "max",
                                    e.target.value
                                  )
                                )
                              }
                              className={filterFieldClass}
                              aria-label="Maximum combined MPG"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="shrink-0 border-t border-border bg-card/95 backdrop-blur-sm p-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={clearFilters}
                disabled={!hasActiveFilters}
                className="order-2 sm:order-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="order-1 sm:order-2 flex-1 rounded-xl bg-primary text-toolbar-accent-foreground px-4 py-2.5 text-sm font-semibold hover:bg-toolbar-accent-hover transition-colors shadow-sm"
              >
                View results
                {activeFilterCount > 0 ? (
                  <span className="ml-1.5 tabular-nums opacity-90">({filteredVehicles.length})</span>
                ) : null}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Floating list toolbar */}
      {!error && vehicles.length > 0 && !filtersOpen && (
        <div
          className="fixed left-2 sm:left-3 z-50"
          style={{ top: toolbarTop != null ? toolbarTop : TOOLBAR_TOP_MIN_PX }}
          role="presentation"
        >
          <div
            className={`group/toolbar flex flex-col rounded-2xl overflow-visible transition-[width] duration-300 border border-border/90 bg-card/95 backdrop-blur-md shadow-xl motion-reduce:transition-none ${
              toolbarExpanded ? "ease-in" : "ease-out"
            } ${
              /* Wide enough for labels + per-page; overflow-visible so native <select> popups aren’t clipped */
              toolbarExpanded
                ? "w-[min(13.5rem,calc(100vw-0.75rem))] min-w-0"
                : "w-[3.25rem] min-w-[3.25rem]"
            }`}
            style={{ boxShadow: "0 8px 30px -8px rgba(0,0,0,0.22)" }}
            onMouseEnter={() => setToolbarHover(true)}
            onMouseLeave={() => setToolbarHover(false)}
            role="toolbar"
            aria-label="Inventory tools"
          >
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              title={hasActiveFilters ? `Filters — ${activeFilterCount} active` : "Open filters"}
              className={`relative inline-flex items-center rounded-t-2xl py-3 text-sm font-medium whitespace-nowrap transition-[color,background-color,gap,padding,justify-content] duration-300 motion-reduce:transition-none ${
                toolbarExpanded ? "justify-start gap-2.5 px-3.5 ease-in" : "justify-center gap-0 px-0 ease-out"
              } text-foreground hover:bg-surface-hover`}
              aria-expanded={filtersOpen}
              aria-label={
                hasActiveFilters
                  ? `Open filters, ${activeFilterCount} active`
                  : "Open filters"
              }
            >
              <span className="relative inline-flex shrink-0 w-9 h-9 items-center justify-center rounded-lg bg-surface-hover/80 text-electric-cyan">
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
                {activeFilterCount > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-toolbar-accent-foreground tabular-nums shadow-sm">
                    {activeFilterCount > 99 ? "99+" : activeFilterCount}
                  </span>
                ) : null}
              </span>
              <span
                className={`overflow-hidden transition-[opacity,max-width] duration-300 motion-reduce:transition-none ${
                  toolbarExpanded
                    ? "max-w-[7rem] opacity-100 ease-in"
                    : "max-w-0 opacity-0 ease-out"
                }`}
              >
                <span className="block text-left leading-tight">
                  <span className="block">Filters</span>
                  {hasActiveFilters ? (
                    <span className="block text-[11px] font-normal text-muted">{activeFilterCount} active</span>
                  ) : null}
                </span>
              </span>
            </button>
            <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent mx-2" aria-hidden />
            <button
              type="button"
              onClick={handleToggleImages}
              title={showImages ? "Hide listing images" : "Show listing images"}
              className={`inline-flex items-center py-3 text-sm font-medium text-foreground hover:bg-surface-hover whitespace-nowrap transition-[color,background-color,gap,padding,justify-content] duration-300 motion-reduce:transition-none ${
                toolbarExpanded ? "justify-start gap-2.5 px-3.5 ease-in" : "justify-center px-0 ease-out"
              }`}
              aria-pressed={showImages}
              aria-label={showImages ? "Hide images (list only)" : "Show images"}
            >
              <span className="inline-flex shrink-0 w-9 h-9 items-center justify-center rounded-lg bg-surface-hover/80 text-neon-pink">
                {showImages ? (
                  <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                    />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  </svg>
                ) : (
                  <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.997 0 9.6.722 13.5 2.252-1.968 1.928-3.96 3.09-6.191 4.241M6.228 6.228 3 3m3.228 3.228 3.228 3.228m3.228 3.228 3.228 3.228M3 3l3.228 3.228m12.772 0L21 21M3 21 21 3"
                    />
                  </svg>
                )}
              </span>
              <span
                className={`overflow-hidden transition-[opacity,max-width] duration-300 motion-reduce:transition-none ${
                  toolbarExpanded
                    ? "max-w-[7rem] opacity-100 ease-in"
                    : "max-w-0 opacity-0 ease-out"
                }`}
              >
                {showImages ? "Hide images" : "Show images"}
              </span>
            </button>
            <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent mx-2" aria-hidden />
            <div
              className={`inline-flex w-full min-w-0 items-center py-3 text-foreground transition-[gap,padding,justify-content] duration-300 motion-reduce:transition-none ${
                toolbarExpanded ? "justify-start gap-2.5 px-3.5 ease-in" : "justify-center px-0 ease-out"
              }`}
            >
              <span className="inline-flex shrink-0 w-9 h-9 items-center justify-center rounded-lg bg-surface-hover/80 text-secondary">
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 10h16M4 14h16M4 18h16"
                  />
                </svg>
              </span>
              <div
                className={`min-w-0 overflow-hidden transition-[opacity,max-width] duration-300 motion-reduce:transition-none ${
                  toolbarExpanded
                    ? "max-w-[min(12rem,calc(100vw-5rem))] opacity-100 ease-in delay-75 motion-reduce:delay-0 pointer-events-auto"
                    : "max-w-0 opacity-0 ease-out delay-0 pointer-events-none"
                }`}
                title="Vehicles per page"
              >
                <div className="group relative inline-flex shrink-0 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-primary/30">
                  {/* Visual chrome only; real clicks hit the full-area select layered on top (native open works). */}
                  <div
                    className="pointer-events-none inline-flex max-w-full items-center gap-2 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm font-medium group-hover:bg-surface-hover"
                    aria-hidden
                  >
                    <span className="shrink-0 text-muted">per page</span>
                    <span className="relative inline-flex w-[2.875rem] shrink-0 items-center justify-end pr-5 tabular-nums text-foreground">
                      {itemsPerPage}
                      <svg
                        className="absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                        aria-hidden
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </span>
                  </div>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className="absolute inset-0 z-10 h-full min-h-[2.25rem] w-full cursor-pointer opacity-[0.01]"
                    aria-label="Vehicles per page"
                    tabIndex={toolbarExpanded ? undefined : -1}
                  >
                    {PAGE_SIZE_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            {showAddLink && isAdmin && (
              <>
                <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent mx-2" aria-hidden />
                <Link
                  href="/create"
                  title="Add a vehicle"
                  className={`inline-flex items-center py-3 text-sm font-semibold whitespace-nowrap bg-toolbar-accent text-toolbar-accent-foreground hover:bg-toolbar-accent-hover transition-[background-color,gap,padding,justify-content] duration-300 motion-reduce:transition-none ${
                    toolbarExpanded ? "justify-start gap-2.5 px-3.5 ease-in" : "justify-center px-0 ease-out"
                  }`}
                  aria-label="Add Vehicle"
                >
                  <span className="inline-flex shrink-0 w-9 h-9 items-center justify-center rounded-lg bg-white/15">
                    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                  </span>
                  <span
                    className={`overflow-hidden transition-[opacity,max-width] duration-300 motion-reduce:transition-none ${
                      toolbarExpanded
                        ? "max-w-[8rem] opacity-100 ease-in"
                        : "max-w-0 opacity-0 ease-out"
                    }`}
                  >
                    Add vehicle
                  </span>
                </Link>
              </>
            )}
            <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent mx-2" aria-hidden />
            <button
              type="button"
              onClick={() => {
                setToolbarPinned((p) => !p);
                if (toolbarPinned) setToolbarHover(false);
              }}
              title={toolbarExpanded ? "Collapse toolbar" : "Expand toolbar"}
              className={`inline-flex items-center justify-center py-2.5 rounded-b-2xl px-2 text-muted hover:text-foreground hover:bg-surface-hover transition-[color,background-color,justify-content] duration-300 motion-reduce:transition-none text-xs ${
                toolbarExpanded ? "justify-end gap-1 pr-3 ease-in" : "ease-out"
              }`}
              aria-label={toolbarExpanded ? "Collapse toolbar (unpin)" : "Expand toolbar (pin)"}
            >
              {toolbarExpanded ? (
                <>
                  <span className="hidden sm:inline mr-1 text-muted">Collapse</span>
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 19.5l-7.5-7.5 7.5-7.5m-6 0l-7.5 7.5 7.5 7.5" />
                  </svg>
                </>
              ) : (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 4.5l7.5 7.5-7.5 7.5m6-15l7.5 7.5-7.5 7.5" />
                </svg>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Main content: toolbar overlays and does not take space; items use full width */}
      <div>
      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3 text-sm">
          {error} — make sure the backend is running (e.g. <code className="rounded bg-red-100 dark:bg-red-900/50 px-1">dotnet run</code> in backend/VehicleInventory).
        </div>
      )}

      {!error && isLoading && vehicles.length === 0 && (
        <p className="text-muted animate-pulse">{archivedOnly ? "Loading sold vehicles…" : "Loading inventory…"}</p>
      )}
      {!error && !isLoading && vehicles.length === 0 && (
        <p className="text-muted">{archivedOnly ? "No sold vehicles." : "No vehicles in inventory yet."}</p>
      )}

      {!error && vehicles.length > 0 && filteredVehicles.length === 0 && (
        <p className="text-muted">
          No vehicles match your filters. <button type="button" onClick={clearFilters} className="underline hover:no-underline">Clear filters</button>
        </p>
      )}

      {!error && filteredVehicles.length > 0 && (
        <>
          <div className="group mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[11px] border border-border/60 bg-card/25 px-4 py-3 shadow-sm transition-[background-color,border-color,box-shadow] duration-200 ease-out hover:border-border hover:bg-card/92 hover:shadow-md">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-foreground/90">
              <p className="m-0 font-medium">
                {(() => {
                  const total = filteredVehicles.length;
                  const start = total > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
                  const end = total > 0 ? Math.min(start + paginatedVehicles.length - 1, total) : 0;
                  const range = total > 0 ? `${start}–${end} of ${total}` : "0";
                  return (
                    <>
                      Showing {range} vehicle{total !== 1 ? "s" : ""}
                      {hasActiveFilters && vehicles.length !== total ? (
                        <>{" "}
                          <span className="font-normal text-foreground/70">(filtered from {vehicles.length})</span>
                        </>
                      ) : null}
                      {totalPages > 1 ? <> · Page {currentPage} of {totalPages}</> : null}
                    </>
                  );
                })()}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-surface-hover hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
                >
                  Reset filters
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground/90">
                <span>Show</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="rounded-lg border border-border/50 bg-surface/30 px-2 py-1.5 text-sm font-medium text-foreground backdrop-blur-sm transition-colors duration-200 hover:border-border hover:bg-surface/95 focus:border-border focus:bg-surface/95 focus:outline-none focus:ring-2 focus:ring-primary/30 group-hover:border-border group-hover:bg-surface/88"
                  aria-label="Vehicles per page"
                >
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>per page</span>
              </label>
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <div className="flex items-center gap-1">
                  {(() => {
                    const delta = 2;
                    const nums = new Set<number>([1, totalPages]);
                    for (let p = Math.max(1, currentPage - delta); p <= Math.min(totalPages, currentPage + delta); p++) nums.add(p);
                    const sorted = [...nums].sort((a, b) => a - b);
                    const pages: (number | "ellipsis")[] = [];
                    sorted.forEach((p, i) => {
                      if (i > 0 && p > sorted[i - 1]! + 1) pages.push("ellipsis");
                      pages.push(p);
                    });
                    return pages.map((item, i) =>
                      item === "ellipsis" ? (
                        <span key={`ellipsis-${i}`} className="px-1.5 text-muted">…</span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setCurrentPage(item)}
                          className={`min-w-[2rem] rounded-lg border px-2 py-1.5 text-sm font-medium transition-colors ${
                            item === currentPage
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-surface text-foreground hover:bg-surface-hover"
                          }`}
                        >
                          {item}
                        </button>
                      )
                    );
                  })()}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            )}
            </div>
          </div>
          <motion.ul
            ref={inventoryGridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            variants={listVariants}
            initial="hidden"
            animate="show"
            key={`inventory-${currentPage}-${(currentPage - 1) * itemsPerPage}`}
          >
          {paginatedVehicles.map((v) => {
            const isActive = v.id === activeVehicleId;
            const urls = v.imageUrls ?? [];
            const validUrls = urls.filter(
              (u) => loadedImageUrls.has(u) && !failedImageUrls.has(u)
            );
            const imagesReady =
              urls.length === 0 ||
              urls.every((u) => loadedImageUrls.has(u) || failedImageUrls.has(u));
            const showCycle =
              isActive && validUrls.length > 1 && previousCycleIndex !== cycleIndex;
            const displayIndex = isActive && validUrls.length > 1
              ? cycleIndex % validUrls.length
              : 0;
            const displayUrl = validUrls[displayIndex] ?? validUrls[0];
            const prevUrl = validUrls[previousCycleIndex % validUrls.length];
            const currUrl = validUrls[cycleIndex % validUrls.length];
            return (
            <motion.li
              key={v.id}
              variants={cardVariants}
              className="min-h-0 flex"
              data-vehicle-id={v.id}
              onMouseEnter={() => {
                setHoveredVehicleId(v.id);
                resetCycleState();
              }}
              onMouseLeave={() => {
                setHoveredVehicleId(null);
                resetCycleState();
              }}
              onTouchStart={() => {
                if (!isHoverCapable) {
                  setTappedVehicleId(v.id);
                  resetCycleState();
                }
              }}
            >
              <div className="w-full rounded-xl p-[1px] bg-gradient-to-br from-neon-pink to-electric-cyan shadow-sm hover:shadow-lg hover:scale-[1.02] transition-all duration-200 ease-out">
                <div className="flex flex-col w-full h-full rounded-[11px] bg-card/55 overflow-hidden">
                <Link
                  href={`/vehicle/${v.id}`}
                  onMouseEnter={() => prefetchVehicle(v.id)}
                  className="flex flex-col flex-1 min-h-0 p-5"
                >
                  {/* Square crop; padding-bottom hack for reliable height on iOS Safari. Wait until all images are loaded before showing so cycling has no flash. */}
                  {showImages && (
                    <div className="w-full flex-shrink-0 mb-4 rounded-lg bg-surface overflow-hidden relative" style={{ paddingBottom: "100%" }}>
                      <div className="absolute inset-0">
                        {!imagesReady ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-muted/30 rounded-lg" aria-hidden>
                            <svg className="w-8 h-8 text-muted animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          </div>
                        ) : validUrls.length === 0 ? (
                          <span className="flex items-center justify-center w-full h-full text-muted text-sm">No image</span>
                        ) : showCycle && prevUrl && currUrl ? (
                          <>
                            <img
                              src={toSameOriginImageUrl(prevUrl)}
                              alt=""
                              aria-hidden
                              className="image-cycle-fade absolute inset-0 w-full h-full object-cover object-center block"
                              style={{ opacity: crossfadeStep === 0 ? 1 : 0, zIndex: 0 }}
                              loading="lazy"
                              decoding="async"
                              onLoad={() => markImageLoaded(prevUrl)}
                              onError={() => setFailedImageUrls((prev) => new Set(prev).add(prevUrl))}
                            />
                            <img
                              src={toSameOriginImageUrl(currUrl)}
                              alt={`${v.year} ${v.make} ${v.model}`}
                              className="image-cycle-fade absolute inset-0 w-full h-full object-cover object-center block"
                              style={{ opacity: crossfadeStep === 0 ? 0 : 1, zIndex: 1 }}
                              loading="lazy"
                              decoding="async"
                              onLoad={() => markImageLoaded(currUrl)}
                              onError={() => setFailedImageUrls((prev) => new Set(prev).add(currUrl))}
                            />
                          </>
                        ) : displayUrl ? (
                          <img
                            src={toSameOriginImageUrl(displayUrl)}
                            alt={`${v.year} ${v.make} ${v.model}`}
                            className="w-full h-full object-cover object-center block"
                            loading="lazy"
                            decoding="async"
                            onLoad={() => markImageLoaded(displayUrl)}
                            onError={() => setFailedImageUrls((prev) => new Set(prev).add(displayUrl))}
                          />
                        ) : (
                          <span className="flex items-center justify-center w-full h-full text-muted text-sm">No image</span>
                        )}
                      </div>
                      {validUrls.length > 1 && (
                        <div
                          className={`absolute bottom-2 left-0 right-0 flex justify-center z-10 transition-opacity duration-200 ease-out ${
                            isActive ? "opacity-100" : "opacity-[0.28]"
                          }`}
                          aria-hidden
                        >
                          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-1.5 py-1 shadow-md backdrop-blur-sm dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
                            {validUrls.map((_, i) => (
                              <span
                                key={i}
                                className={`rounded-full transition-all duration-200 ${
                                  i === displayIndex
                                    ? "bg-primary w-5 h-2 shadow-[0_0_0_1px_rgba(0,0,0,0.12)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.2)]"
                                    : "w-2 h-2 bg-muted ring-1 ring-foreground/20"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex flex-col flex-1 min-h-0">
                    <h3 className="font-semibold text-foreground text-lg line-clamp-2">
                      {v.year} {v.make} {v.model}
                    </h3>
                    <p className="mt-1 text-primary text-sm line-clamp-1">
                      {[v.transmission, v.fuelType, v.drive].filter(Boolean).join(" · ") || "—"}
                    </p>
                    {v.engine && (
                      <p className="mt-0.5 text-soft-accent text-xs line-clamp-1">{v.engine}</p>
                    )}
                    <div className="mt-auto pt-3 flex items-end justify-between gap-2">
                      <ListedPriceWithDocFee
                        price={v.price}
                        documentationFee={documentationFee}
                        variant="card"
                      />
                      <span className="text-electric-cyan">{formatMileage(v.mileage)}</span>
                    </div>
                    {archivedOnly && v.isArchived && hasSaleDetails(v) && (
                      <div className="mt-3 rounded-lg border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2.5 text-xs space-y-1.5">
                        <p className="font-semibold text-amber-900 dark:text-amber-100">Sale record</p>
                        {v.soldPrice != null && (
                          <p>
                            <span className="text-muted">Sale price</span>{" "}
                            <span className="font-medium text-foreground">{formatPrice(v.soldPrice)}</span>
                          </p>
                        )}
                        {v.soldTo?.trim() ? (
                          <p className="text-foreground">
                            <span className="text-muted">Sold to</span> {v.soldTo}
                          </p>
                        ) : null}
                        {v.soldDate ? (
                          <p className="text-foreground">
                            <span className="text-muted">Sale date</span> {formatSaleDate(v.soldDate)}
                          </p>
                        ) : null}
                        {v.soldComments?.trim() ? (
                          <p className="text-foreground line-clamp-3" title={v.soldComments}>
                            <span className="text-muted block mb-0.5">Comments</span>
                            {v.soldComments}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </Link>
                <div className="h-px bg-gradient-to-r from-neon-pink to-electric-cyan" aria-hidden />
                <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleShare(e, v)}
                        className="p-2 rounded-lg text-electric-cyan hover:opacity-80 hover:bg-surface-hover transition-colors"
                        aria-label="Share this listing"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleSave(e, v)}
                        className="p-2 rounded-lg text-electric-cyan hover:opacity-80 hover:bg-surface-hover transition-colors"
                        aria-label={isFavorite(v.id) ? "Remove from saved" : "Save to favorites"}
                      >
                        {isFavorite(v.id) ? (
                          <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                        )}
                      </button>
                    </div>
                    <span
                      className="text-xs text-muted tabular-nums whitespace-nowrap"
                      aria-label={
                        isAdmin
                          ? `${formatViewCountLabel(v)}, ${formatSaveCountLabel(v)}`
                          : formatViewCountLabel(v)
                      }
                    >
                      {formatViewCountLabel(v)}
                      {isAdmin ? (
                        <>
                          {" "}
                          <span className="text-muted">·</span> {formatSaveCountLabel(v)}
                        </>
                      ) : null}
                    </span>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={`/vehicle/${v.id}/edit`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-lg text-electric-cyan hover:opacity-80 hover:bg-surface-hover transition-colors"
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
                        className="p-2 rounded-lg text-red-500 dark:text-red-300 hover:text-red-600 dark:hover:text-red-200 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              </div>
            </motion.li>
          );
          })}
          </motion.ul>
          {/* Toast for list Share / Save */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg border border-border bg-card shadow-lg px-4 py-3 text-sm font-medium text-foreground toast-notification"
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
