"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CreateVehicleRequest, CreateMaintenanceRequest } from "../models/CreateVehicleRequest";
import { createVehicle, updateVehicle, uploadVehicleImages } from "../lib/vehicleApi";
import { SESSION_EXPIRED_MESSAGE } from "../lib/authApi";
import { MODELS_BY_MAKE } from "../data/modelsByMake";
import {
  getCustomMakes,
  addCustomMake,
  getAllCustomModels,
  addCustomModel,
  getCustomYears,
  addCustomYear,
} from "../lib/customSuggestions";

const TRANSMISSION_OPTIONS = ["Automatic", "Manual", "CVT", "SemiAutomatic", "DualClutch"] as const;
const FUEL_OPTIONS = ["Gasoline", "Diesel", "Electric", "Hybrid", "Hydrogen"] as const;
const DRIVE_OPTIONS = ["FWD", "RWD", "AWD", "4WD"] as const;
const TITLE_OPTIONS = ["Clean", "Salvage", "Rebuilt", "Branded", "Flood", "Hail", "Lemon", "Junk", "Unknown"] as const;

/** Vehicle makes for Make field autocomplete, ordered by likelihood (popular/common first). */
const MAKE_OPTIONS = [
  "Toyota", "Ford", "Chevrolet", "Honda", "Nissan", "Jeep", "Hyundai", "Kia", "GMC", "Ram",
  "Dodge", "Subaru", "Mazda", "Volkswagen", "BMW", "Mercedes-Benz", "Lexus", "Audi", "Cadillac",
  "Buick", "Tesla", "Acura", "Infiniti", "Lincoln", "Chrysler", "Genesis", "Mitsubishi", "Volvo",
  "Porsche", "Land Rover", "Mini", "Jaguar", "Fiat", "Alfa Romeo", "Maserati", "Ferrari",
  "Bentley", "Aston Martin", "Lamborghini", "Rolls-Royce", "Polestar", "Mercury", "Saab",
];

const defaultForm: CreateVehicleRequest = {
  make: "",
  model: "",
  year: new Date().getFullYear(),
  price: 0,
  mileage: 0,
  transmission: "",
  fuelType: "",
  title: "",
  engine: "",
  drive: "",
  vin: "",
  exterior: "",
  interior: "",
  doors: 0,
  seats: 0,
  mpgCity: 0,
  mpgHighway: 0,
  mpgCombined: 0,
  horsepower: 0,
  torque: 0,
  cylinders: 0,
  stockNumber: 0,
  description: "",
  comments: "",
  features: [],
  imageUrls: [],
  maintenanceRecords: [],
};

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-sm font-medium text-neutral-600 dark:text-neutral-400">{label}</label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500";

/** Capitalize first letter of each word (e.g. "some make" -> "Some Make"). */
function toPascalCase(s: string): string {
  return s
    .trim()
    .replace(/\b\w+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

/** Normalize for filter: lowercase, remove spaces (so "Land Rover" and "land rover" match as same). */
function normalizeForFilter(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

/** Option matches query when normalized option contains normalized query as substring. */
function optionMatchesQuery(option: string, query: string): boolean {
  const q = normalizeForFilter(query);
  if (!q) return true;
  return normalizeForFilter(option).includes(q);
}

/** Resolve make key to canonical key from a record (case/spacing insensitive) for model lookup. */
function resolveMakeKey(enteredMake: string, keys: string[]): string | null {
  const n = normalizeForFilter(enteredMake);
  if (!n) return null;
  const key = keys.find((k) => normalizeForFilter(k) === n);
  return key ?? null;
}

type VehicleFormProps = {
  /** When set, form is in edit mode: initializes from initialData and submit calls updateVehicle. */
  vehicleId?: string;
  initialData?: CreateVehicleRequest;
  /** Called when API returns 401 (e.g. session expired). Use to redirect to login with return URL. */
  onSessionExpired?: () => void;
  /** When true, show a floating submit button in the bottom-right (for create page). */
  showFloatingSubmit?: boolean;
  /** Called when the form becomes dirty (user has changed any field) or is reset. */
  onDirtyChange?: (dirty: boolean) => void;
};

export default function VehicleForm({ vehicleId, initialData, onSessionExpired, showFloatingSubmit, onDirtyChange }: VehicleFormProps = {}) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<CreateVehicleRequest>(initialData ?? defaultForm);
  const [isDirty, setDirty] = useState(false);
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => {
    if (initialData) {
      setForm(initialData);
      setFeaturesText(initialData.features?.join(", ") ?? "");
      setDirty(false);
    }
  }, [initialData]);
  const [featuresText, setFeaturesText] = useState(initialData?.features?.join(", ") ?? "");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
  const [imageUploadProgress, setImageUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [imageDropActive, setImageDropActive] = useState(false);
  const [imageReorderDragIndex, setImageReorderDragIndex] = useState<number | null>(null);
  const [imageReorderDropTargetIndex, setImageReorderDropTargetIndex] = useState<number | null>(null);
  const [imageJustMovedIndex, setImageJustMovedIndex] = useState<number | null>(null);
  const [makeDropdownOpen, setMakeDropdownOpen] = useState(false);
  const [highlightedMakeIndex, setHighlightedMakeIndex] = useState(0);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);
  const [highlightedYearIndex, setHighlightedYearIndex] = useState(0);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [highlightedModelIndex, setHighlightedModelIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const makeBlurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const yearBlurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modelBlurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [customMakes, setCustomMakes] = useState<string[]>([]);
  const [customYears, setCustomYears] = useState<number[]>([]);
  const [customModelsByMake, setCustomModelsByMake] = useState<Record<string, string[]>>({});

  function update<K extends keyof CreateVehicleRequest>(field: K, value: CreateVehicleRequest[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSubmitError(null);
    setDirty(true);
  }

  /** Select all text when input receives focus so user can replace by typing. */
  const selectAllOnFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.target.select();
  };

  /** Integer-only: strip non-digits, don't reset to 0 on invalid keypress, store number (no leading zeros in display). */
  const handleIntegerChange = <K extends keyof CreateVehicleRequest>(
    field: K,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const raw = e.target.value;
    const stripped = raw.replace(/\D/g, "");
    if (raw === "") {
      update(field, 0 as CreateVehicleRequest[K]);
    } else if (stripped !== "") {
      update(field, Number(stripped) as CreateVehicleRequest[K]);
    }
    /* else: only non-numeric typed, don't update so value doesn't reset */
  };

  /** Format price for display: commas, no $ (prefix is separate). */
  const formatPriceDisplay = (n: number) => {
    if (n === 0 || Number.isNaN(n)) return "";
    return n.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
  };

  /** Price: strip $ and commas, allow digits and one decimal, don't reset on invalid. */
  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, "").replace(/\$/g, "");
    const allowed = raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
    if (raw === "") {
      update("price", 0);
    } else if (allowed !== "") {
      const n = Number(allowed);
      if (!Number.isNaN(n)) update("price", n);
    }
  };

  /** Format integer for display with commas (e.g. mileage). */
  const formatIntegerWithCommas = (n: number) => {
    if (n === 0 || Number.isNaN(n)) return "";
    return n.toLocaleString("en-US");
  };

  /** Mileage: strip commas, then integer-only, don't reset on invalid. */
  const handleMileageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, "");
    const stripped = raw.replace(/\D/g, "");
    if (raw === "") {
      update("mileage", 0);
    } else if (stripped !== "") {
      update("mileage", Number(stripped));
    }
  };

  /** Year: digits only, max 4 digits; open year dropdown when there are matches. */
  const handleYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const stripped = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (stripped === "") {
      update("year", 0);
      setYearDropdownOpen(yearOptions.length > 0);
      setHighlightedYearIndex(0);
    } else {
      update("year", Number(stripped));
      const q = stripped;
      const nextFiltered = yearOptions.filter((y) => String(y).includes(q));
      if (nextFiltered.length > 0) {
        setYearDropdownOpen(true);
        setHighlightedYearIndex(0);
      } else {
        setYearDropdownOpen(false);
      }
    }
  };

  /** Year suggestions: 1900 through current year. */
  const yearOptions = Array.from(
    { length: new Date().getFullYear() - 1900 + 1 },
    (_, i) => 1900 + i
  ).reverse();

  /** Make suggestions: predefined + custom; match when normalized option contains normalized query (substring, ignore case/spacing). */
  const filteredMakes = useMemo(() => {
    const q = (form.make || "").trim();
    const predefined = !q ? MAKE_OPTIONS : MAKE_OPTIONS.filter((m) => optionMatchesQuery(m, q));
    const customFiltered = !q
      ? customMakes.filter((m) => !MAKE_OPTIONS.some((p) => p.toLowerCase() === m.toLowerCase()))
      : customMakes.filter(
          (m) =>
            !MAKE_OPTIONS.some((p) => p.toLowerCase() === m.toLowerCase()) && optionMatchesQuery(m, q)
        );
    return [...predefined, ...customFiltered];
  }, [form.make, customMakes]);

  /** Year suggestions: predefined + custom; match when year string contains query (substring, same text). */
  const filteredYears = useMemo(() => {
    const hasYear = form.year != null && form.year !== 0;
    const q = hasYear ? String(form.year).trim() : "";
    const predefined = !q ? yearOptions : yearOptions.filter((y) => String(y).includes(q));
    const customFiltered = !q
      ? customYears.filter((y) => !yearOptions.includes(y))
      : customYears.filter((y) => !yearOptions.includes(y) && String(y).includes(q));
    return [...predefined, ...customFiltered];
  }, [form.year, yearOptions, customYears]);

  /** Model suggestions for current make (predefined + custom); match when normalized option contains normalized query (substring, ignore case/spacing). Make key resolved case-insensitively. */
  const filteredModels = useMemo(() => {
    const makeKey = (form.make || "").trim();
    if (!makeKey) return [];
    const predefinedKey = resolveMakeKey(makeKey, Object.keys(MODELS_BY_MAKE));
    const predefined = predefinedKey ? (MODELS_BY_MAKE[predefinedKey] ?? []) : [];
    const customKey = resolveMakeKey(makeKey, Object.keys(customModelsByMake));
    const custom = customKey ? (customModelsByMake[customKey] ?? []) : [];
    const merged = [...predefined, ...custom.filter((m) => !predefined.some((p) => p.toLowerCase() === m.toLowerCase()))];
    const q = (form.model || "").trim();
    if (!q) return merged;
    return merged.filter((m) => optionMatchesQuery(m, q));
  }, [form.make, form.model, customModelsByMake]);

  /** Models to show in dropdown: when user has typed, show only filtered matches; when empty, show all for make (e.g. on focus). */
  const suggestedModels = useMemo(() => {
    const makeKey = (form.make || "").trim();
    if (!makeKey) return [];
    const modelQuery = (form.model || "").trim();
    if (modelQuery) return filteredModels;
    const predefinedKey = resolveMakeKey(makeKey, Object.keys(MODELS_BY_MAKE));
    const predefined = predefinedKey ? (MODELS_BY_MAKE[predefinedKey] ?? []) : [];
    const customKey = resolveMakeKey(makeKey, Object.keys(customModelsByMake));
    const custom = customKey ? (customModelsByMake[customKey] ?? []) : [];
    const forMake = [...predefined, ...custom.filter((m) => !predefined.some((p) => p.toLowerCase() === m.toLowerCase()))];
    return forMake;
  }, [form.make, form.model, filteredModels, customModelsByMake]);

  /** Complete Make from first/highlighted suggestion and close dropdown. */
  const completeMake = (index: number) => {
    if (filteredMakes.length === 0) return;
    const i = Math.max(0, Math.min(index, filteredMakes.length - 1));
    update("make", filteredMakes[i]);
    setMakeDropdownOpen(false);
  };

  const handleMakeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const trimmed = (form.make || "").trim();
    const hasTyped = trimmed.length > 0;
    if (makeDropdownOpen && filteredMakes.length > 0) {
      switch (e.key) {
        case "Enter":
          e.preventDefault();
          if (hasTyped) completeMake(highlightedMakeIndex);
          return;
        case "Tab":
          if (hasTyped) completeMake(highlightedMakeIndex);
          return;
        case "ArrowDown":
          e.preventDefault();
          setHighlightedMakeIndex((prev) => (prev + 1) % filteredMakes.length);
          return;
        case "ArrowUp":
          e.preventDefault();
          setHighlightedMakeIndex((prev) => (prev - 1 + filteredMakes.length) % filteredMakes.length);
          return;
        case "Escape":
          e.preventDefault();
          setMakeDropdownOpen(false);
          return;
        default:
          break;
      }
    }
    if (hasTyped && (e.key === "Enter" || e.key === "Tab") && filteredMakes.length === 0) {
      if (e.key === "Enter") e.preventDefault();
      update("make", toPascalCase(trimmed));
      setMakeDropdownOpen(false);
    }
  };

  const handleMakeFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
    if (filteredMakes.length > 0) {
      setMakeDropdownOpen(true);
      setHighlightedMakeIndex(0);
    }
  };

  const handleMakeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    update("make", e.target.value);
    const next = e.target.value.trim();
    const base = [...MAKE_OPTIONS, ...customMakes.filter((m) => !MAKE_OPTIONS.some((p) => p.toLowerCase() === m.toLowerCase()))];
    const nextList = next ? base.filter((m) => optionMatchesQuery(m, next)) : base;
    if (nextList.length > 0) {
      setMakeDropdownOpen(true);
      setHighlightedMakeIndex(0);
    } else {
      setMakeDropdownOpen(false);
    }
  };

  const handleMakeBlur = () => {
    if (makeBlurTimerRef.current) clearTimeout(makeBlurTimerRef.current);
    makeBlurTimerRef.current = setTimeout(() => {
      setMakeDropdownOpen(false);
      const v = (form.make || "").trim();
      if (v) update("make", toPascalCase(v));
    }, 200);
  };

  /** Complete Year from first/highlighted suggestion. */
  const completeYear = (index: number) => {
    if (filteredYears.length === 0) return;
    const i = Math.max(0, Math.min(index, filteredYears.length - 1));
    update("year", filteredYears[i]);
    setYearDropdownOpen(false);
  };

  const handleYearKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const yearVal = form.year ? Number(form.year) : 0;
    const hasTyped = yearVal !== 0 && String(form.year || "").trim().length > 0;
    if (yearDropdownOpen && filteredYears.length > 0) {
      switch (e.key) {
        case "Enter":
          e.preventDefault();
          if (hasTyped) completeYear(highlightedYearIndex);
          return;
        case "Tab":
          if (hasTyped) completeYear(highlightedYearIndex);
          return;
        case "ArrowDown":
          e.preventDefault();
          setHighlightedYearIndex((prev) => (prev + 1) % filteredYears.length);
          return;
        case "ArrowUp":
          e.preventDefault();
          setHighlightedYearIndex((prev) => (prev - 1 + filteredYears.length) % filteredYears.length);
          return;
        case "Escape":
          e.preventDefault();
          setYearDropdownOpen(false);
          return;
        default:
          break;
      }
    }
    if (hasTyped && (e.key === "Enter" || e.key === "Tab") && filteredYears.length === 0) {
      if (e.key === "Enter") e.preventDefault();
      setYearDropdownOpen(false);
    }
  };

  const handleYearFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
    if (filteredYears.length > 0) {
      setYearDropdownOpen(true);
      setHighlightedYearIndex(0);
    }
  };

  const handleYearBlur = () => {
    if (yearBlurTimerRef.current) clearTimeout(yearBlurTimerRef.current);
    yearBlurTimerRef.current = setTimeout(() => setYearDropdownOpen(false), 200);
  };

  /** Complete Model from first/highlighted suggestion. */
  const completeModel = (index: number) => {
    if (suggestedModels.length === 0) return;
    const i = Math.max(0, Math.min(index, suggestedModels.length - 1));
    update("model", suggestedModels[i]);
    setModelDropdownOpen(false);
  };

  const handleModelKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const trimmed = (form.model || "").trim();
    const hasTyped = trimmed.length > 0;
    if (modelDropdownOpen && suggestedModels.length > 0) {
      switch (e.key) {
        case "Enter":
          e.preventDefault();
          if (hasTyped) completeModel(highlightedModelIndex);
          return;
        case "Tab":
          if (hasTyped) completeModel(highlightedModelIndex);
          return;
        case "ArrowDown":
          e.preventDefault();
          setHighlightedModelIndex((prev) => (prev + 1) % suggestedModels.length);
          return;
        case "ArrowUp":
          e.preventDefault();
          setHighlightedModelIndex((prev) => (prev - 1 + suggestedModels.length) % suggestedModels.length);
          return;
        case "Escape":
          e.preventDefault();
          setModelDropdownOpen(false);
          return;
        default:
          break;
      }
    }
    if (hasTyped && (e.key === "Enter" || e.key === "Tab") && suggestedModels.length === 0) {
      if (e.key === "Enter") e.preventDefault();
      update("model", toPascalCase(trimmed));
      setModelDropdownOpen(false);
    }
  };

  const handleModelFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
    if (suggestedModels.length > 0) {
      setModelDropdownOpen(true);
      setHighlightedModelIndex(0);
    }
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    update("model", e.target.value);
    const makeKey = (form.make || "").trim();
    if (!makeKey) {
      setModelDropdownOpen(false);
      return;
    }
    const predefinedKey = resolveMakeKey(makeKey, Object.keys(MODELS_BY_MAKE));
    const predefined = predefinedKey ? (MODELS_BY_MAKE[predefinedKey] ?? []) : [];
    const customKey = resolveMakeKey(makeKey, Object.keys(customModelsByMake));
    const custom = customKey ? (customModelsByMake[customKey] ?? []) : [];
    const forMake = [...predefined, ...custom.filter((m) => !predefined.some((p) => p.toLowerCase() === m.toLowerCase()))];
    const q = e.target.value.trim();
    const nextList = !q ? forMake : forMake.filter((m) => optionMatchesQuery(m, q));
    if (nextList.length > 0) {
      setModelDropdownOpen(true);
      setHighlightedModelIndex(0);
    } else {
      setModelDropdownOpen(false);
      setHighlightedModelIndex(0);
    }
  };

  const handleModelBlur = () => {
    if (modelBlurTimerRef.current) clearTimeout(modelBlurTimerRef.current);
    modelBlurTimerRef.current = setTimeout(() => {
      setModelDropdownOpen(false);
      const v = (form.model || "").trim();
      if (v) update("model", toPascalCase(v));
    }, 200);
  };

  useEffect(() => {
    setCustomMakes(getCustomMakes());
    setCustomYears(getCustomYears());
    setCustomModelsByMake(getAllCustomModels());
  }, []);

  useEffect(() => {
    return () => {
      if (makeBlurTimerRef.current) clearTimeout(makeBlurTimerRef.current);
      if (yearBlurTimerRef.current) clearTimeout(yearBlurTimerRef.current);
      if (modelBlurTimerRef.current) clearTimeout(modelBlurTimerRef.current);
    };
  }, []);

  function addImageUrl() {
    const url = imageUrlInput.trim();
    if (!url) return;
    update("imageUrls", [...(form.imageUrls || []), url]);
    setImageUrlInput("");
  }

  function removeImageUrl(index: number) {
    const next = form.imageUrls?.filter((_, i) => i !== index) ?? [];
    update("imageUrls", next);
  }

  const IMAGE_REORDER_TYPE = "application/x-vehicle-image-index";

  function handleImageReorderDragStart(index: number) {
    setImageReorderDragIndex(index);
    // Set both so we can detect in drop and avoid section file-drop handling
    if (typeof document !== "undefined") {
      document.body.style.cursor = "grabbing";
    }
  }

  function handleImageReorderDragEnd() {
    setImageReorderDragIndex(null);
    setImageReorderDropTargetIndex(null);
    if (typeof document !== "undefined") {
      document.body.style.cursor = "";
    }
  }

  function handleImageReorderDragOver(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    setImageReorderDropTargetIndex(dropIndex);
  }

  function handleImageReorderDrop(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    e.stopPropagation();
    const raw = e.dataTransfer.getData(IMAGE_REORDER_TYPE);
    setImageReorderDropTargetIndex(null);
    if (raw === "") return;
    const dragIndex = parseInt(raw, 10);
    if (Number.isNaN(dragIndex) || dragIndex === dropIndex) {
      setImageReorderDragIndex(null);
      return;
    }
    const urls = [...(form.imageUrls ?? [])];
    const [removed] = urls.splice(dragIndex, 1);
    urls.splice(dropIndex, 0, removed);
    update("imageUrls", urls);
    setImageReorderDragIndex(null);
    setImageJustMovedIndex(dropIndex);
    setTimeout(() => setImageJustMovedIndex(null), 450);
  }

  async function processImageFiles(files: File[]) {
    if (!files.length) return;
    setImageUploadError(null);
    setImageUploading(true);
    setImageUploadProgress(null);
    try {
      const urls = await uploadVehicleImages(files, (current, total) => {
        setImageUploadProgress({ current, total });
      });
      update("imageUrls", [...(form.imageUrls ?? []), ...urls]);
    } catch (err) {
      setImageUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setImageUploading(false);
      setImageUploadProgress(null);
    }
  }

  async function handleImageFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    await processImageFiles(Array.from(files));
    e.target.value = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleImageDrop(e: React.DragEvent) {
    e.preventDefault();
    setImageDropActive(false);
    if (imageUploading) return;
    const items = e.dataTransfer?.items;
    const files: File[] = [];
    if (items) {
      for (let i = 0; i < items.length; i++) {
        const entry = items[i];
        if (entry.kind === "file") {
          const file = entry.getAsFile();
          if (file && file.type.startsWith("image/")) files.push(file);
        }
      }
    } else if (e.dataTransfer?.files) {
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        const file = e.dataTransfer.files[i];
        if (file.type.startsWith("image/")) files.push(file);
      }
    }
    if (files.length) processImageFiles(files);
  }

  function handleImageDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!imageUploading && e.dataTransfer?.types?.includes("Files")) setImageDropActive(true);
  }

  function handleImageDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setImageDropActive(false);
  }

  function syncFeaturesFromText() {
    const list = featuresText
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    update("features", list);
  }

  function addMaintenanceRecord(record: CreateMaintenanceRequest) {
    update("maintenanceRecords", [...(form.maintenanceRecords ?? []), record]);
  }

  function removeMaintenanceRecord(index: number) {
    const next = form.maintenanceRecords?.filter((_, i) => i !== index) ?? [];
    update("maintenanceRecords", next);
  }

  function buildPayload(): CreateVehicleRequest {
    syncFeaturesFromText();
    const features = featuresText
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      ...form,
      features: features.length ? features : [],
      engine: form.engine || "",
      title: form.title || "",
      drive: form.drive || "",
      vin: form.vin || "",
      exterior: form.exterior || "",
      interior: form.interior || "",
      description: form.description || "",
      comments: form.comments || "",
    };
  }

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const payload = buildPayload();
      if (vehicleId) {
        await updateVehicle(vehicleId, payload);
        router.push(`/vehicle/${vehicleId}`);
      } else {
        await createVehicle(payload);
        const mk = (form.make || "").trim();
        const md = (form.model || "").trim();
        const yr = form.year ? Number(form.year) : 0;
        if (mk && !MAKE_OPTIONS.some((m) => m.toLowerCase() === mk.toLowerCase())) {
          addCustomMake(toPascalCase(mk));
          setCustomMakes(getCustomMakes());
        }
        if (mk && md && !(MODELS_BY_MAKE[mk] ?? []).some((m) => m.toLowerCase() === md.toLowerCase())) {
          addCustomModel(toPascalCase(mk), toPascalCase(md));
          setCustomModelsByMake(getAllCustomModels());
        }
        if (yr && !yearOptions.includes(yr)) {
          addCustomYear(yr);
          setCustomYears(getCustomYears());
        }
        router.push("/");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : (vehicleId ? "Failed to update vehicle" : "Failed to create vehicle");
      if (message === SESSION_EXPIRED_MESSAGE && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form id="vehicle-form" onSubmit={submit} className="max-w-4xl space-y-8">
      <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">{vehicleId ? "Edit Vehicle" : "Add Vehicle"}</h2>

      {submitError && (
        <p className="text-red-600 dark:text-red-400 text-sm">{submitError}</p>
      )}

      {/* Vehicle images: upload from device (mobile/PC), drag-and-drop, or paste URL */}
      <section
        className={`space-y-4 rounded-xl border-2 border-dashed transition-colors ${
          imageDropActive ? "border-primary bg-primary/5 dark:bg-primary/10" : "border-neutral-200 dark:border-neutral-700"
        }`}
        onDragOver={handleImageDragOver}
        onDragLeave={handleImageDragLeave}
        onDrop={handleImageDrop}
      >
        <div className="p-4 sm:p-6 space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Vehicle images
        </h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Upload from your device (camera or gallery on mobile, file picker on PC), drag and drop images here, or paste an image URL below. Drag thumbnails to change order.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageFilesSelected}
            disabled={imageUploading}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={imageUploading}
            className="rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 disabled:opacity-50"
          >
            {imageUploading
              ? imageUploadProgress
                ? `Uploading ${imageUploadProgress.current} of ${imageUploadProgress.total}…`
                : "Uploading…"
              : "Choose images"}
          </button>
        </div>
        {imageUploading && imageUploadProgress && imageUploadProgress.total > 1 && (
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 max-w-xs rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
              <div
                className="h-full bg-neutral-600 dark:bg-neutral-400 transition-all duration-200"
                style={{ width: `${(100 * imageUploadProgress.current) / imageUploadProgress.total}%` }}
              />
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {imageUploadProgress.current} of {imageUploadProgress.total}
            </span>
          </div>
        )}
        {imageUploadError && (
          <p className="text-sm text-red-600 dark:text-red-400">{imageUploadError}</p>
        )}
        <div className="flex gap-2 flex-wrap items-center">
          <input
            className={inputClass + " flex-1 min-w-50"}
            onFocus={selectAllOnFocus}
            placeholder="Or paste image URL (https://...)"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addImageUrl())}
          />
          <button
            type="button"
            onClick={addImageUrl}
            className="rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700"
          >
            Add URL
          </button>
        </div>
        {form.imageUrls && form.imageUrls.length > 0 && (
          <ul
            className="flex flex-wrap gap-3"
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setImageReorderDropTargetIndex(null);
            }}
          >
            {form.imageUrls.map((url, i) => (
              <li
                key={url}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(IMAGE_REORDER_TYPE, String(i));
                  e.dataTransfer.effectAllowed = "move";
                  handleImageReorderDragStart(i);
                }}
                onDragEnd={handleImageReorderDragEnd}
                onDragOver={(e) => handleImageReorderDragOver(e, i)}
                onDrop={(e) => handleImageReorderDrop(e, i)}
                className={`relative group cursor-grab active:cursor-grabbing rounded-lg border-2 transition-all duration-200 ease-out ${
                  imageReorderDragIndex === i
                    ? "opacity-90 scale-110 shadow-xl z-20 border-primary/50"
                    : imageReorderDropTargetIndex === i && imageReorderDragIndex !== null
                      ? "border-primary ring-2 ring-primary/40 ring-offset-2 ring-offset-white dark:ring-offset-neutral-900 z-10"
                      : imageJustMovedIndex === i
                        ? "image-just-moved"
                        : "border-transparent"
                }`}
              >
                <div className="relative w-24 h-24 rounded-lg border border-neutral-200 dark:border-neutral-600 overflow-hidden bg-neutral-100 dark:bg-neutral-800 pointer-events-none">
                  <Image src={url} alt="" fill sizes="96px" className="object-cover" draggable={false} />
                </div>
                <button
                  type="button"
                  onClick={() => removeImageUrl(i)}
                  className="absolute top-1 right-1 rounded bg-red-500/90 text-white text-xs px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                >
                  Remove
                </button>
                <span className="absolute bottom-1 left-1 rounded bg-black/60 text-white text-xs px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none" aria-hidden>
                  Drag to reorder
                </span>
              </li>
            ))}
          </ul>
        )}
        </div>
      </section>

      {/* Basics */}
      <section className="space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Basics
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Make">
            <div className="relative">
              <input
                className={inputClass}
                autoComplete="off"
                placeholder="e.g. Toyota"
                value={form.make}
                onFocus={handleMakeFocus}
                onChange={handleMakeChange}
                onBlur={handleMakeBlur}
                onKeyDown={handleMakeKeyDown}
              />
              {makeDropdownOpen && filteredMakes.length > 0 && (
                <ul
                  className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 shadow-lg"
                  role="listbox"
                >
                  {filteredMakes.map((make, i) => (
                    <li
                      key={make}
                      role="option"
                      aria-selected={i === Math.min(highlightedMakeIndex, filteredMakes.length - 1)}
                      className={`cursor-pointer px-3 py-2 text-sm ${
                        i === Math.min(highlightedMakeIndex, filteredMakes.length - 1)
                          ? "bg-neutral-200 dark:bg-neutral-600"
                          : "bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                      }`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        update("make", make);
                        setMakeDropdownOpen(false);
                      }}
                    >
                      {make}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Field>
          <Field label="Model">
            <div className="relative">
              <input
                className={inputClass}
                autoComplete="off"
                placeholder="e.g. Camry"
                value={form.model}
                onFocus={handleModelFocus}
                onChange={handleModelChange}
                onBlur={handleModelBlur}
                onKeyDown={handleModelKeyDown}
              />
              {modelDropdownOpen && suggestedModels.length > 0 && (
                <ul
                  className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 shadow-lg"
                  role="listbox"
                >
                  {suggestedModels.map((model, i) => (
                    <li
                      key={model}
                      role="option"
                      aria-selected={i === Math.min(highlightedModelIndex, suggestedModels.length - 1)}
                      className={`cursor-pointer px-3 py-2 text-sm ${
                        i === Math.min(highlightedModelIndex, suggestedModels.length - 1)
                          ? "bg-neutral-200 dark:bg-neutral-600"
                          : "bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                      }`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        update("model", model);
                        setModelDropdownOpen(false);
                      }}
                    >
                      {model}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Field>
          <Field label="Year">
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                className={inputClass}
                autoComplete="off"
                maxLength={4}
                placeholder="e.g. 2024"
                value={form.year || ""}
                onFocus={handleYearFocus}
                onChange={handleYearChange}
                onBlur={handleYearBlur}
                onKeyDown={handleYearKeyDown}
              />
              {yearDropdownOpen && filteredYears.length > 0 && (
                <ul
                  className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 shadow-lg"
                  role="listbox"
                >
                  {filteredYears.map((y, i) => (
                    <li
                      key={y}
                      role="option"
                      aria-selected={i === Math.min(highlightedYearIndex, filteredYears.length - 1)}
                      className={`cursor-pointer px-3 py-2 text-sm ${
                        i === Math.min(highlightedYearIndex, filteredYears.length - 1)
                          ? "bg-neutral-200 dark:bg-neutral-600"
                          : "bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                      }`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        update("year", y);
                        setYearDropdownOpen(false);
                      }}
                    >
                      {y}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Field>
          <Field label="Price">
            <div className="relative flex">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-500 dark:text-neutral-400">
                $
              </span>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass + " pl-7"}
                onFocus={selectAllOnFocus}
                placeholder="0"
                value={formatPriceDisplay(form.price ?? 0)}
                onChange={handlePriceChange}
              />
            </div>
          </Field>
          <Field label="Mileage">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              placeholder="0"
              value={formatIntegerWithCommas(form.mileage ?? 0)}
              onChange={handleMileageChange}
            />
          </Field>
          <Field label="Stock number">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              placeholder="0"
              value={form.stockNumber ?? ""}
              onChange={(e) => handleIntegerChange("stockNumber", e)}
            />
          </Field>
          <Field label="Transmission">
            <select
              className={inputClass}
              value={form.transmission}
              onChange={(e) => update("transmission", e.target.value)}
            >
              {TRANSMISSION_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Fuel type">
            <select
              className={inputClass}
              value={form.fuelType}
              onChange={(e) => update("fuelType", e.target.value)}
            >
              {FUEL_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Title">
            <select
              className={inputClass}
              value={form.title ?? ""}
              onChange={(e) => update("title", e.target.value || "")}
            >
              <option value="">—</option>
              {TITLE_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Drive" className="sm:col-span-2">
            <select
              className={inputClass}
              value={form.drive ?? ""}
              onChange={(e) => update("drive", e.target.value || "")}
            >
              <option value="">—</option>
              {DRIVE_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Engine">
            <input
              className={inputClass}
              onFocus={selectAllOnFocus}
              placeholder="e.g. 2.5L I4"
              value={form.engine ?? ""}
              onChange={(e) => update("engine", e.target.value || "")}
            />
          </Field>
          <Field label="VIN">
            <input
              className={inputClass}
              onFocus={selectAllOnFocus}
              placeholder="17-character VIN"
              value={form.vin ?? ""}
              onChange={(e) => update("vin", e.target.value || "")}
            />
          </Field>
        </div>
      </section>

      {/* Body & interior */}
      <section className="space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Body & interior
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Exterior color">
            <input
              className={inputClass}
              onFocus={selectAllOnFocus}
              placeholder="e.g. Pearl White"
              value={form.exterior ?? ""}
              onChange={(e) => update("exterior", e.target.value || "")}
            />
          </Field>
          <Field label="Interior color">
            <input
              className={inputClass}
              onFocus={selectAllOnFocus}
              placeholder="e.g. Black"
              value={form.interior ?? ""}
              onChange={(e) => update("interior", e.target.value || "")}
            />
          </Field>
          <Field label="Doors">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.doors ?? ""}
              onChange={(e) => handleIntegerChange("doors", e)}
            />
          </Field>
          <Field label="Seats">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.seats ?? ""}
              onChange={(e) => handleIntegerChange("seats", e)}
            />
          </Field>
        </div>
      </section>

      {/* Performance */}
      <section className="space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Performance
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="MPG city">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.mpgCity ?? ""}
              onChange={(e) => handleIntegerChange("mpgCity", e)}
            />
          </Field>
          <Field label="MPG highway">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.mpgHighway ?? ""}
              onChange={(e) => handleIntegerChange("mpgHighway", e)}
            />
          </Field>
          <Field label="MPG combined">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.mpgCombined ?? ""}
              onChange={(e) => handleIntegerChange("mpgCombined", e)}
            />
          </Field>
          <Field label="Horsepower">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.horsepower ?? ""}
              onChange={(e) => handleIntegerChange("horsepower", e)}
            />
          </Field>
          <Field label="Torque (lb-ft)">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.torque ?? ""}
              onChange={(e) => handleIntegerChange("torque", e)}
            />
          </Field>
          <Field label="Cylinders">
            <input
              type="text"
              inputMode="numeric"
              className={inputClass}
              onFocus={selectAllOnFocus}
              value={form.cylinders ?? ""}
              onChange={(e) => handleIntegerChange("cylinders", e)}
            />
          </Field>
        </div>
      </section>

      {/* Description & features */}
      <section className="space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Details
        </h3>
        <Field label="Description">
          <textarea
            className={inputClass + " min-h-20"}
            onFocus={selectAllOnFocus}
            placeholder="Vehicle description"
            value={form.description ?? ""}
            onChange={(e) => update("description", e.target.value || "")}
          />
        </Field>
        <Field label="Comments">
          <textarea
            className={inputClass + " min-h-15"}
            onFocus={selectAllOnFocus}
            placeholder="Internal comments"
            value={form.comments ?? ""}
            onChange={(e) => update("comments", e.target.value || "")}
          />
        </Field>
        <Field label="Features (comma or newline separated)">
          <textarea
            className={inputClass + " min-h-15"}
            onFocus={selectAllOnFocus}
            placeholder="e.g. Heated seats, Sunroof, Backup camera"
            value={featuresText}
            onChange={(e) => {
              setFeaturesText(e.target.value);
              setDirty(true);
            }}
            onBlur={syncFeaturesFromText}
          />
        </Field>
      </section>

      {/* Maintenance records - simple add form */}
      <section className="space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Maintenance records (optional)
        </h3>
        <MaintenanceRecordEntry onAdd={addMaintenanceRecord} />
        {(form.maintenanceRecords?.length ?? 0) > 0 && (
          <ul className="space-y-2">
            {form.maintenanceRecords!.map((rec, i) => (
              <li key={i} className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-600 p-3 text-sm">
                <span>{rec.date} — {rec.description} ({rec.mileage} mi)</span>
                <button type="button" onClick={() => removeMaintenanceRecord(i)} className="text-red-600 dark:text-red-400 hover:underline">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-neutral-900 dark:bg-neutral-100 px-6 py-2 text-sm font-medium text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-colors"
      >
        {submitting ? (vehicleId ? "Saving…" : "Creating…") : (vehicleId ? "Save changes" : "Create vehicle")}
      </button>

      {showFloatingSubmit && (
        <button
          type="submit"
          disabled={submitting}
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full bg-neutral-900 dark:bg-neutral-100 px-5 py-3 text-sm font-medium text-white dark:text-neutral-900 shadow-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-900"
          aria-label={vehicleId ? "Save changes" : "Create vehicle"}
        >
          {vehicleId ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          )}
          {submitting ? (vehicleId ? "Saving…" : "Creating…") : (vehicleId ? "Save changes" : "Create Vehicle")}
        </button>
      )}
    </form>
  );
}

function MaintenanceRecordEntry({ onAdd }: { onAdd: (r: CreateMaintenanceRequest) => void }) {
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [mileage, setMileage] = useState<number | "">("");

  function handleAdd() {
    if (!date || !description.trim()) return;
    onAdd({
      date,
      description: description.trim(),
      mileage: mileage === "" ? 0 : mileage,
    });
    setDate("");
    setDescription("");
    setMileage("");
  }

  const selectAllOnFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => e.target.select();

  const handleMileageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const stripped = raw.replace(/\D/g, "");
    if (raw === "") setMileage("");
    else if (stripped !== "") setMileage(Number(stripped));
  };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <input
        type="date"
        className={inputClass + " w-40"}
        onFocus={selectAllOnFocus}
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <input
        className={inputClass + " flex-1 min-w-30"}
        onFocus={selectAllOnFocus}
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <input
        type="text"
        inputMode="numeric"
        className={inputClass + " w-28"}
        onFocus={selectAllOnFocus}
        placeholder="Mileage"
        value={mileage === "" ? "" : mileage}
        onChange={handleMileageChange}
      />
      <button type="button" onClick={handleAdd} className="rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2 text-sm">
        Add record
      </button>
    </div>
  );
}
