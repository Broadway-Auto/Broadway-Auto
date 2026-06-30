"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { VehicleDto } from "../../../models/Vehicle";
import { CreateVehicleRequest } from "../../../models/CreateVehicleRequest";
import {
  getVehicle,
  deleteVehicle,
  updateVehicle,
  VEHICLE_SAVE_COUNT_EVENT,
  VEHICLE_VIEW_COUNT_EVENT,
  shouldRequestServerViewIncrement,
  shouldSendVehicleViewIncrement,
  type VehicleSaveCountDetail,
  type VehicleViewCountDetail,
} from "../../../lib/vehicleApi";
import { submitContactInquiry } from "../../../lib/contactApi";
import VehicleImageCarousel from "../../../components/VehicleImageCarousel";
import ListedPriceWithDocFee from "../../../components/ListedPriceWithDocFee";
import { useDocumentationFee } from "../../../hooks/useDocumentationFee";
import { useAuth } from "../../../components/AuthProvider";
import { useFavorites } from "../../../components/FavoritesProvider";

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
}

function formatViewCountLabel(v: VehicleDto): string {
  const views = v.viewCount ?? 0;
  return `${views.toLocaleString()} view${views === 1 ? "" : "s"}`;
}

function formatSaveCountLabel(v: VehicleDto): string {
  const saves = v.saveCount ?? 0;
  return `${saves.toLocaleString()} ${saves === 1 ? "person" : "people"} saved`;
}

function todayDateInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const SOLD_TO_MAX = 200;
const SOLD_COMMENTS_MAX = 5000;

/** Strip display to integer/fraction parts for comma formatting while typing. */
function stripMoneyToParts(display: string): { intStr: string; fracStr: string; trailingDot: boolean } {
  const normalized = display.replace(/[$,\s]/g, "");
  if (normalized === "") return { intStr: "", fracStr: "", trailingDot: false };
  const dot = normalized.indexOf(".");
  if (dot === -1) {
    return { intStr: normalized.replace(/\D/g, ""), fracStr: "", trailingDot: false };
  }
  const intStr = normalized.slice(0, dot).replace(/\D/g, "");
  const afterDot = normalized.slice(dot + 1);
  const fracStr = afterDot.replace(/\D/g, "").slice(0, 2);
  const trailingDot = normalized.endsWith(".") && fracStr === "";
  return { intStr, fracStr, trailingDot };
}

function buildMoneyDisplay(parts: { intStr: string; fracStr: string; trailingDot: boolean }): string {
  const { intStr, fracStr, trailingDot } = parts;
  if (!intStr && !fracStr && !trailingDot) return "";

  let intClean = intStr.replace(/\D/g, "");
  if (intClean.length > 1) intClean = intClean.replace(/^0+/, "") || "0";
  if (intClean === "" && (fracStr || trailingDot)) intClean = "0";
  if (intClean === "" && !fracStr && trailingDot) return "0.";

  const intFormatted = intClean.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (trailingDot && fracStr === "") return `${intFormatted}.`;
  if (fracStr) return `${intFormatted}.${fracStr}`;
  return intFormatted;
}

/** Reformats sale amount with thousands separators as the user types. */
function formatSaleAmountFromUserInput(display: string): string {
  return buildMoneyDisplay(stripMoneyToParts(display));
}

/** Initial display when opening the modal (from numeric list price). */
function formatSaleAmountInitial(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "";
  return formatSaleAmountFromUserInput(String(n));
}

function parseSaleAmountForSubmit(display: string): { ok: true; value: number } | { ok: false; message: string } {
  const s = display.replace(/[$,\s]/g, "").trim();
  if (!s || s === ".") return { ok: false, message: "Enter a sale amount." };
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n)) return { ok: false, message: "Enter a valid sale amount." };
  if (n < 0) return { ok: false, message: "Sale amount cannot be negative." };
  if (n > 99_999_999) return { ok: false, message: "Sale amount is too large." };
  return { ok: true, value: n };
}

type SoldFormFieldErrors = {
  amount?: string;
  soldTo?: string;
  soldDate?: string;
  comments?: string;
};

function validateSoldForm(fields: {
  soldAmount: string;
  soldTo: string;
  soldDate: string;
  soldComments: string;
}): SoldFormFieldErrors {
  const errors: SoldFormFieldErrors = {};
  const amountResult = parseSaleAmountForSubmit(fields.soldAmount);
  if (!amountResult.ok) errors.amount = amountResult.message;

  const to = fields.soldTo.trim();
  if (!to) errors.soldTo = "Enter who the vehicle was sold to.";
  else if (to.length > SOLD_TO_MAX) errors.soldTo = `Sold to must be at most ${SOLD_TO_MAX} characters.`;

  const d = fields.soldDate.trim();
  if (!d) errors.soldDate = "Choose a sale date.";
  else {
    const parsed = new Date(`${d}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) errors.soldDate = "Enter a valid sale date.";
    else {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (parsed.getTime() > today.getTime()) errors.soldDate = "Sale date cannot be in the future.";
    }
  }

  if (fields.soldComments.length > SOLD_COMMENTS_MAX) {
    errors.comments = `Comments must be at most ${SOLD_COMMENTS_MAX} characters.`;
  }
  return errors;
}

function formatSaleDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { dateStyle: "medium" });
}

function vehicleToRequest(v: VehicleDto): CreateVehicleRequest {
  return {
    make: v.make ?? "",
    model: v.model ?? "",
    year: v.year ?? 0,
    price: v.price ?? 0,
    mileage: v.mileage ?? 0,
    transmission: v.transmission ?? "",
    fuelType: v.fuelType ?? "",
    title: v.title ?? "",
    engine: v.engine ?? "",
    drive: v.drive ?? "",
    vin: v.vin ?? "",
    exterior: v.exterior ?? "",
    interior: v.interior ?? "",
    doors: v.doors ?? 0,
    seats: v.seats ?? 0,
    mpgCity: v.mpgCity ?? 0,
    mpgHighway: v.mpgHighway ?? 0,
    mpgCombined: v.mpgCombined ?? 0,
    horsepower: v.horsepower ?? 0,
    torque: v.torque ?? 0,
    cylinders: v.cylinders ?? 0,
    stockNumber: v.stockNumber ?? 0,
    description: v.description ?? "",
    comments: v.comments ?? "",
    features: v.features ?? [],
    imageUrls: v.imageUrls ?? [],
    maintenanceRecords: (v.maintenanceRecords ?? []).map((r) => ({ date: r.date, description: r.description, mileage: r.mileage })),
    isArchived: v.isArchived,
    soldPrice: v.soldPrice ?? undefined,
    soldTo: v.soldTo ?? undefined,
    soldDate: v.soldDate ?? undefined,
    soldComments: v.soldComments ?? undefined,
  };
}

type ContactPopoverProps = {
  vehicleId: string;
  vehicleTitle: string;
  onClose: () => void;
};

type ContactMethod = "Phone" | "Email" | "Text message" | "Either";

function getPhoneDigits(s: string): string {
  return (s ?? "").replace(/\D/g, "");
}

function formatUSPhone(digits: string): string {
  const d = digits.slice(0, 10);
  if (d.length === 0) return "";
  if (d.length <= 3) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

function ContactPopover({ vehicleId, vehicleTitle, onClose }: ContactPopoverProps) {
  const [contactMethod, setContactMethod] = useState<ContactMethod>("Either");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phoneDisplay, setPhoneDisplay] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const showPhone = contactMethod === "Phone" || contactMethod === "Text message" || contactMethod === "Either";
  const showEmail = contactMethod === "Email" || contactMethod === "Either";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const phoneDigits = getPhoneDigits((formData.get("phone") as string) ?? "");
    const email = (formData.get("email") as string)?.trim() ?? "";
    const timeframe = (formData.get("timeframe") as string)?.trim() ?? "";
    const name = (formData.get("name") as string)?.trim() ?? "";
    const message = (formData.get("message") as string)?.trim() ?? "";

    const nextErrors: Record<string, string> = {};

    if (showPhone && contactMethod !== "Either" && !phoneDigits) {
      nextErrors.phone = "Phone number is required.";
    }
    if (showEmail && contactMethod !== "Either" && !email) {
      nextErrors.email = "Email is required.";
    }
    if (contactMethod === "Either" && !phoneDigits && !email) {
      nextErrors.contact = "Please provide at least a phone number or email.";
    }
    if (showPhone && phoneDigits && phoneDigits.length !== 10) {
      nextErrors.phone = "Please enter a valid 10-digit phone number.";
    }
    if (showEmail && email) {
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRe.test(email)) nextErrors.email = "Please enter a valid email address.";
    } else if (showEmail && contactMethod === "Email" && !email) {
      nextErrors.email = "Email is required.";
    }
    if (!timeframe) {
      nextErrors.timeframe = "Please select a preferred time to contact.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitContactInquiry({
        vehicleId,
        vehicleTitle,
        name: name || undefined,
        contactMethod,
        phone: phoneDigits || undefined,
        email: email || undefined,
        timeframe,
        message: message || undefined,
      });
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to send. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const clearError = (field: string) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      if (field === "phone" || field === "email") delete next.contact;
      return next;
    });
  };

  const validatePhoneOnBlur = () => {
    const digits = getPhoneDigits(phoneDisplay);
    if (contactMethod !== "Either" && showPhone && !digits) {
      setErrors((prev) => ({ ...prev, phone: "Phone number is required." }));
      return;
    }
    if (showPhone && digits && digits.length !== 10) {
      setErrors((prev) => ({ ...prev, phone: "Please enter a valid 10-digit phone number." }));
      return;
    }
    clearError("phone");
  };

  const validateEmailOnBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const email = (e.target.value as string)?.trim() ?? "";
    if (contactMethod === "Email" && !email) {
      setErrors((prev) => ({ ...prev, email: "Email is required." }));
      return;
    }
    if (email) {
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRe.test(email)) setErrors((prev) => ({ ...prev, email: "Please enter a valid email address." }));
      else clearError("email");
    } else {
      clearError("email");
    }
  };

  const validateTimeframeOnBlur = (e: React.FocusEvent<HTMLSelectElement>) => {
    const value = (e.target.value as string)?.trim() ?? "";
    if (!value) setErrors((prev) => ({ ...prev, timeframe: "Please select a preferred time to contact." }));
    else clearError("timeframe");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-foreground/50 backdrop-blur-sm"
        aria-label="Close"
      />
      <div
        className="relative w-full max-w-md rounded-xl border border-border bg-card shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-title"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 id="contact-title" className="text-lg font-semibold text-foreground">
            Contact us
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <p className="text-sm text-muted">
            About: <span className="font-medium text-foreground">{vehicleTitle}</span>
          </p>
          <div>
            <label htmlFor="contact-name" className="mb-1 block text-sm font-medium text-foreground">
              Name <span className="text-muted font-normal">(optional)</span>
            </label>
            <input
              id="contact-name"
              type="text"
              name="name"
              autoComplete="name"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              Preferred contact method
            </label>
            <div className="flex flex-wrap gap-3">
              {(["Phone", "Email", "Text message", "Either"] as const).map((method) => (
                <label key={method} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="contactMethod"
                    value={method}
                    checked={contactMethod === method}
                    onChange={() => {
                      setContactMethod(method);
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.contact;
                        delete next.phone;
                        delete next.email;
                        return next;
                      });
                    }}
                    className="rounded-full border-border text-primary cursor-pointer"
                  />
                  <span className="text-sm text-foreground">{method}</span>
                </label>
              ))}
            </div>
            {errors.contact && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">{errors.contact}</p>
            )}
            {submitError && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">{submitError}</p>
            )}
          </div>
          {showPhone && (
            <div>
              <label htmlFor="contact-phone" className="mb-1 block text-sm font-medium text-foreground">
                {contactMethod === "Text message" ? "Phone number (for text)" : contactMethod === "Either" ? "Phone" : "Phone number"}
                {contactMethod !== "Either" && <span className="text-red-500 dark:text-red-400"> *</span>}
              </label>
              <input type="hidden" name="phone" value={getPhoneDigits(phoneDisplay)} />
              <input
                id="contact-phone"
                type="tel"
                value={phoneDisplay}
                onChange={(e) => setPhoneDisplay(formatUSPhone(getPhoneDigits(e.target.value)))}
                autoComplete="tel"
                onFocus={() => clearError("phone")}
                onBlur={validatePhoneOnBlur}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-foreground bg-surface ${
                  errors.phone ? "border-red-500 dark:border-red-400" : "border-border"
                }`}
                placeholder="(555) 123-4567"
                inputMode="numeric"
                maxLength={14}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "contact-phone-error" : undefined}
              />
              {errors.phone && (
                <p id="contact-phone-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">{errors.phone}</p>
              )}
            </div>
          )}
          {showEmail && (
            <div>
              <label htmlFor="contact-email" className="mb-1 block text-sm font-medium text-foreground">
                Email
                {contactMethod !== "Either" && <span className="text-red-500 dark:text-red-400"> *</span>}
              </label>
              <input
                id="contact-email"
                type="email"
                name="email"
                autoComplete="email"
                onFocus={() => clearError("email")}
                onBlur={validateEmailOnBlur}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-foreground bg-surface ${
                  errors.email ? "border-red-500 dark:border-red-400" : "border-border"
                }`}
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "contact-email-error" : undefined}
              />
              {errors.email && (
                <p id="contact-email-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">{errors.email}</p>
              )}
            </div>
          )}
          <div>
            <label htmlFor="contact-timeframe" className="mb-1 block text-sm font-medium text-foreground">
              Best time to contact <span className="text-red-500 dark:text-red-400">*</span>
            </label>
            <select
              id="contact-timeframe"
              name="timeframe"
              onFocus={() => clearError("timeframe")}
              onBlur={validateTimeframeOnBlur}
              className={`w-full rounded-lg border px-3 py-2 text-sm text-foreground bg-surface ${
                errors.timeframe ? "border-red-500 dark:border-red-400" : "border-border"
              }`}
              aria-invalid={!!errors.timeframe}
              aria-describedby={errors.timeframe ? "contact-timeframe-error" : undefined}
            >
              <option value="">Select…</option>
              <option value="morning">Morning (8am – 12pm)</option>
              <option value="afternoon">Afternoon (12pm – 5pm)</option>
              <option value="evening">Evening (5pm – 8pm)</option>
              <option value="asap">ASAP</option>
              <option value="any">No preference</option>
            </select>
            {errors.timeframe && (
              <p id="contact-timeframe-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">{errors.timeframe}</p>
            )}
          </div>
          <div>
            <label htmlFor="contact-message" className="mb-1 block text-sm font-medium text-foreground">
              Message <span className="text-muted font-normal">(optional)</span>
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={3}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground resize-none"
              placeholder="Any questions or notes…"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-lg bg-primary text-white px-3 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {submitting ? "Sending…" : "Send request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function VehicleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;
  const { isAdmin } = useAuth();
  const { toggleFavorite, isFavorite } = useFavorites();
  const documentationFee = useDocumentationFee();
  const [vehicle, setVehicle] = useState<VehicleDto | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<null | "specs" | "performance" | "description" | "features" | "maintenance" | "comments">(null);
  const [sectionSaving, setSectionSaving] = useState(false);
  const [maintenanceEditRows, setMaintenanceEditRows] = useState<{ date: string; description: string; mileage: number }[] | null>(null);
  const [soldModalOpen, setSoldModalOpen] = useState(false);
  const [soldAmount, setSoldAmount] = useState("");
  const [soldTo, setSoldTo] = useState("");
  const [soldDate, setSoldDate] = useState(() => todayDateInput());
  const [soldComments, setSoldComments] = useState("");
  const [soldModalError, setSoldModalError] = useState<string | null>(null);
  const [soldFieldErrors, setSoldFieldErrors] = useState<SoldFormFieldErrors>({});

  const openSoldModal = useCallback(() => {
    if (!vehicle) return;
    setSoldAmount(formatSaleAmountInitial(vehicle.price ?? 0));
    setSoldTo("");
    setSoldDate(todayDateInput());
    setSoldComments("");
    setSoldModalError(null);
    setSoldFieldErrors({});
    setSoldModalOpen(true);
  }, [vehicle]);

  const handleEscape = useCallback(() => {
    if (soldModalOpen) {
      setSoldModalOpen(false);
      return;
    }
    if (editingSection) {
      setEditingSection(null);
      if (editingSection === "maintenance") setMaintenanceEditRows(null);
    } else if (contactOpen) setContactOpen(false);
    else if (lightboxOpen) setLightboxOpen(false);
    else router.push("/");
  }, [soldModalOpen, editingSection, contactOpen, lightboxOpen, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleEscape();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleEscape]);

  useEffect(() => {
    if (contactOpen || soldModalOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [contactOpen, soldModalOpen]);

  useEffect(() => {
    if (!id) return;
    const recordView =
      shouldRequestServerViewIncrement(id) && shouldSendVehicleViewIncrement(id);
    getVehicle(id, { recordView })
      .then(setVehicle)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicle"));
  }, [id]);

  useEffect(() => {
    const onSaveCount = (e: Event) => {
      const d = (e as CustomEvent<VehicleSaveCountDetail>).detail;
      if (!d?.vehicleId || d.vehicleId !== id) return;
      setVehicle((v) => (v ? { ...v, saveCount: d.saveCount } : v));
    };
    const onViewCount = (e: Event) => {
      const d = (e as CustomEvent<VehicleViewCountDetail>).detail;
      if (!d?.vehicleId || d.vehicleId !== id) return;
      setVehicle((v) => (v ? { ...v, viewCount: d.viewCount } : v));
    };
    window.addEventListener(VEHICLE_SAVE_COUNT_EVENT, onSaveCount);
    window.addEventListener(VEHICLE_VIEW_COUNT_EVENT, onViewCount);
    return () => {
      window.removeEventListener(VEHICLE_SAVE_COUNT_EVENT, onSaveCount);
      window.removeEventListener(VEHICLE_VIEW_COUNT_EVENT, onViewCount);
    };
  }, [id]);

  if (error) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3">
          {error}
        </div>
        <Link href="/" className="mt-4 inline-block text-muted hover:underline">← Back to inventory</Link>
      </main>
    );
  }

  if (!vehicle) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <p className="text-muted">Loading…</p>
      </main>
    );
  }

  const specItems = [
    vehicle.engine && { label: "Engine", value: vehicle.engine },
    vehicle.drive && { label: "Drive", value: vehicle.drive },
    vehicle.transmission && { label: "Transmission", value: vehicle.transmission },
    vehicle.fuelType && { label: "Fuel type", value: vehicle.fuelType },
    vehicle.title && { label: "Title", value: vehicle.title },
    vehicle.doors ? { label: "Doors", value: String(vehicle.doors) } : null,
    vehicle.seats ? { label: "Seats", value: String(vehicle.seats) } : null,
    vehicle.exterior && { label: "Exterior", value: vehicle.exterior },
    vehicle.interior && { label: "Interior", value: vehicle.interior },
    vehicle.vin && { label: "VIN", value: vehicle.vin },
    vehicle.stockNumber ? { label: "Stock #", value: String(vehicle.stockNumber) } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const perfItems = [
    vehicle.mpgCity ? { label: "MPG city", value: String(vehicle.mpgCity) } : null,
    vehicle.mpgHighway ? { label: "MPG highway", value: String(vehicle.mpgHighway) } : null,
    vehicle.mpgCombined ? { label: "MPG combined", value: String(vehicle.mpgCombined) } : null,
    vehicle.horsepower ? { label: "Horsepower", value: String(vehicle.horsepower) } : null,
    vehicle.torque ? { label: "Torque (lb-ft)", value: String(vehicle.torque) } : null,
    vehicle.cylinders ? { label: "Cylinders", value: String(vehicle.cylinders) } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;

  async function handleShare() {
    if (!vehicle) return;
    const url = typeof window !== "undefined" ? `${window.location.origin}/vehicle/${vehicle.id}` : "";
    const text = `Check out this vehicle: ${title}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url, text });
        setToastMessage("Shared!");
      } catch (err) {
        if ((err as Error).name !== "AbortError") setToastMessage("Could not share");
      }
    } else {
      try {
        await navigator.clipboard?.writeText(url);
        setToastMessage("Link copied!");
      } catch {
        setToastMessage("Could not copy link");
      }
    }
    setTimeout(() => setToastMessage(null), 2000);
  }

  function handleToggleSave() {
    if (!vehicle) return;
    const wasFavorite = isFavorite(vehicle.id);
    if (!toggleFavorite(vehicle.id)) {
      setToastMessage("Could not save — enable storage for this site.");
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }
    setToastMessage(wasFavorite ? "Removed from saved" : "Saved");
    setTimeout(() => setToastMessage(null), 2000);
  }

  async function saveSectionUpdate(partial: Partial<CreateVehicleRequest>) {
    if (!vehicle) return;
    setSectionSaving(true);
    try {
      const req: CreateVehicleRequest = { ...vehicleToRequest(vehicle), ...partial };
      const updated = await updateVehicle(vehicle.id, req);
      setVehicle(updated);
      setEditingSection(null);
      setToastMessage("Saved");
      setTimeout(() => setToastMessage(null), 2000);
    } catch (e) {
      setToastMessage(e instanceof Error ? e.message : "Failed to save");
      setTimeout(() => setToastMessage(null), 3000);
    } finally {
      setSectionSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-transparent">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link href="/" className="inline-flex items-center gap-1 text-muted hover:text-foreground transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Back to inventory
          </Link>
          {isAdmin && (
            <div className="flex items-center gap-3">
              {vehicle.isArchived ? (
                <button
                  type="button"
                  onClick={async () => {
                    if (!id) return;
                    setSectionSaving(true);
                    try {
                      const updated = await updateVehicle(id, { ...vehicleToRequest(vehicle), isArchived: false });
                      setVehicle(updated);
                      setToastMessage("Restored to inventory");
                      setTimeout(() => setToastMessage(null), 2000);
                    } catch (e) {
                      setError(e instanceof Error ? e.message : "Failed to restore");
                    } finally {
                      setSectionSaving(false);
                    }
                  }}
                  disabled={sectionSaving}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-hover disabled:opacity-50 transition-colors"
                >
                  {sectionSaving ? "Restoring…" : "Restore to inventory"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openSoldModal}
                  disabled={sectionSaving}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-600 dark:border-amber-500 bg-amber-50 dark:bg-amber-950/50 px-3 py-2 text-sm font-medium text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-50 transition-colors"
                >
                  Mark as sold
                </button>
              )}
              <Link
                href={`/vehicle/${id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-hover transition-colors"
              >
                Edit
              </Link>
              {!deleteConfirm ? (
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
                >
                  Delete
                </button>
              ) : (
                <span className="flex items-center gap-2 text-sm">
                  <span className="text-muted">Remove this vehicle?</span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!id) return;
                      setDeleting(true);
                      try {
                        await deleteVehicle(id);
                        router.replace("/");
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Failed to delete");
                      } finally {
                        setDeleting(false);
                        setDeleteConfirm(false);
                      }
                    }}
                    disabled={deleting}
                    className="rounded bg-red-600 text-white px-2 py-1 text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                  >
                    {deleting ? "Deleting…" : "Yes, delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(false)}
                    disabled={deleting}
                    className="rounded border border-border px-2 py-1 text-sm hover:bg-surface-hover disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Lazy-susan / turntable image carousel */}
        <section className="mb-10">
          <VehicleImageCarousel
            imageUrls={vehicle.imageUrls?.length ? vehicle.imageUrls : []}
            alt={title}
            lightboxOpen={lightboxOpen}
            onLightboxOpenChange={setLightboxOpen}
          />
        </section>

        {/* Vehicle details — intuitive flow */}
        <div className="space-y-8">
          {/* Headline: title, price, mileage, share/save */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold text-foreground tracking-tight">
                {title}
              </h1>
              {vehicle.isArchived && (
                <span className="rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 px-3 py-1 text-sm font-medium">
                  Sold
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-1">
              <ListedPriceWithDocFee
                price={vehicle.price}
                documentationFee={documentationFee}
                variant="detail"
              />
              {vehicle.isArchived && vehicle.soldPrice != null && (
                <span className="text-lg text-muted">
                  Sold for <span className="font-semibold text-foreground">{formatPrice(vehicle.soldPrice)}</span>
                </span>
              )}
              <span className="text-muted">{formatMileage(vehicle.mileage)}</span>
            </div>
            {isAdmin && vehicle.isArchived && (vehicle.soldPrice != null || vehicle.soldTo || vehicle.soldDate || vehicle.soldComments) && (
              <div className="mt-4 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm">
                <h2 className="font-semibold text-foreground mb-2">Sale record</h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                  {vehicle.soldPrice != null && (
                    <>
                      <dt className="text-muted">Sale price</dt>
                      <dd className="text-foreground font-medium">{formatPrice(vehicle.soldPrice)}</dd>
                    </>
                  )}
                  {vehicle.soldTo && (
                    <>
                      <dt className="text-muted">Sold to</dt>
                      <dd className="text-foreground">{vehicle.soldTo}</dd>
                    </>
                  )}
                  {vehicle.soldDate && (
                    <>
                      <dt className="text-muted">Sale date</dt>
                      <dd className="text-foreground">{formatSaleDate(vehicle.soldDate)}</dd>
                    </>
                  )}
                </dl>
                {vehicle.soldComments ? (
                  <p className="mt-3 text-foreground whitespace-pre-wrap">
                    <span className="text-muted font-medium block mb-1">Comments</span>
                    {vehicle.soldComments}
                  </p>
                ) : null}
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3 relative">
              {/* Toast: centered just above the buttons */}
              {toastMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute left-1/2 bottom-full -translate-x-1/2 -translate-y-2 z-50 rounded-lg border border-border bg-card shadow-lg px-4 py-3 text-sm font-medium text-foreground toast-notification whitespace-nowrap"
                >
                  {toastMessage}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
                  aria-label="Share this listing"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  Share
                </button>
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
                  aria-label={isFavorite(vehicle.id) ? "Remove from saved" : "Save to favorites"}
                >
                  {isFavorite(vehicle.id) ? (
                    <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  )}
                  Save
                </button>
                <span
                  className="text-xs text-muted tabular-nums whitespace-nowrap"
                  aria-label={
                    isAdmin
                      ? `${formatViewCountLabel(vehicle)}, ${formatSaveCountLabel(vehicle)}`
                      : formatViewCountLabel(vehicle)
                  }
                >
                  {formatViewCountLabel(vehicle)}
                  {isAdmin ? (
                    <>
                      {" "}
                      <span className="text-muted">·</span> {formatSaveCountLabel(vehicle)}
                    </>
                  ) : null}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary text-white px-4 py-2.5 text-sm font-medium transition-all duration-200 ease-in-out hover:scale-[1.02] hover:shadow-lg active:scale-[0.98] cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                Contact me about this vehicle
              </button>
            </div>
          </section>

          {/* Contact me popover */}
          {contactOpen && (
            <ContactPopover
              vehicleId={vehicle.id}
              vehicleTitle={title}
              onClose={() => setContactOpen(false)}
            />
          )}

          {soldModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <button
                type="button"
                className="absolute inset-0 bg-foreground/40 backdrop-blur-sm cursor-default border-0 w-full h-full"
                aria-label="Close dialog"
                onClick={() => {
                  if (!sectionSaving) setSoldModalOpen(false);
                }}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="sold-modal-title"
                className="relative z-10 w-full max-w-md rounded-xl border border-border bg-card shadow-xl p-6"
              >
              <form
                noValidate
                className="contents"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!id || !vehicle) return;
                  setSoldModalError(null);
                  const nextErrors = validateSoldForm({
                    soldAmount,
                    soldTo,
                    soldDate,
                    soldComments,
                  });
                  setSoldFieldErrors(nextErrors);
                  if (Object.keys(nextErrors).length > 0) return;

                  const amountResult = parseSaleAmountForSubmit(soldAmount);
                  if (!amountResult.ok) return;

                  const d = soldDate.trim() || todayDateInput();
                  setSectionSaving(true);
                  try {
                    const updated = await updateVehicle(id, {
                      ...vehicleToRequest(vehicle),
                      isArchived: true,
                      soldPrice: amountResult.value,
                      soldTo: soldTo.trim(),
                      soldDate: `${d}T12:00:00.000Z`,
                      soldComments: soldComments.trim() || undefined,
                    });
                    setVehicle(updated);
                    setSoldModalOpen(false);
                    setToastMessage("Marked as sold");
                    setTimeout(() => setToastMessage(null), 2000);
                  } catch (err) {
                    setSoldModalError(err instanceof Error ? err.message : "Failed to mark as sold");
                  } finally {
                    setSectionSaving(false);
                  }
                }}
              >
                <h2 id="sold-modal-title" className="text-lg font-semibold text-foreground mb-1">
                  Mark as sold
                </h2>
                <p className="text-sm text-muted mb-4">Record the sale details below.</p>
                {soldModalError && (
                  <div className="mb-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-3 py-2 text-sm">
                    {soldModalError}
                  </div>
                )}
                <div className="space-y-3">
                  <div className="block text-sm">
                    <label htmlFor="sold-amount" className="text-muted font-medium">
                      Sale amount ($)
                    </label>
                    <input
                      id="sold-amount"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-invalid={Boolean(soldFieldErrors.amount)}
                      aria-describedby={soldFieldErrors.amount ? "sold-amount-error" : undefined}
                      className={`mt-1 w-full rounded-lg border bg-surface px-3 py-2 text-foreground ${
                        soldFieldErrors.amount
                          ? "border-red-500 dark:border-red-400 focus:ring-red-500/30"
                          : "border-border focus:ring-primary/30"
                      } focus:outline-none focus:ring-2`}
                      value={soldAmount}
                      onChange={(e) => {
                        setSoldAmount(formatSaleAmountFromUserInput(e.target.value));
                        setSoldFieldErrors((prev) => ({ ...prev, amount: undefined }));
                        setSoldModalError(null);
                      }}
                      onBlur={() => {
                        const errs = validateSoldForm({
                          soldAmount,
                          soldTo,
                          soldDate,
                          soldComments,
                        });
                        if (errs.amount) setSoldFieldErrors((prev) => ({ ...prev, amount: errs.amount }));
                      }}
                    />
                    {soldFieldErrors.amount ? (
                      <p id="sold-amount-error" className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                        {soldFieldErrors.amount}
                      </p>
                    ) : null}
                  </div>
                  <div className="block text-sm">
                    <label htmlFor="sold-to" className="text-muted font-medium">
                      Sold to <span className="text-red-600 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="sold-to"
                      type="text"
                      autoComplete="off"
                      maxLength={SOLD_TO_MAX}
                      aria-invalid={Boolean(soldFieldErrors.soldTo)}
                      aria-describedby={soldFieldErrors.soldTo ? "sold-to-error" : undefined}
                      className={`mt-1 w-full rounded-lg border bg-surface px-3 py-2 text-foreground ${
                        soldFieldErrors.soldTo
                          ? "border-red-500 dark:border-red-400 focus:ring-red-500/30"
                          : "border-border focus:ring-primary/30"
                      } focus:outline-none focus:ring-2`}
                      value={soldTo}
                      onChange={(e) => {
                        const v = e.target.value.slice(0, SOLD_TO_MAX);
                        setSoldTo(v);
                        setSoldFieldErrors((prev) => ({ ...prev, soldTo: undefined }));
                        setSoldModalError(null);
                      }}
                      onBlur={() => {
                        const errs = validateSoldForm({
                          soldAmount,
                          soldTo,
                          soldDate,
                          soldComments,
                        });
                        if (errs.soldTo) setSoldFieldErrors((prev) => ({ ...prev, soldTo: errs.soldTo }));
                      }}
                      placeholder="Buyer name"
                    />
                    {soldFieldErrors.soldTo ? (
                      <p id="sold-to-error" className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                        {soldFieldErrors.soldTo}
                      </p>
                    ) : null}
                  </div>
                  <div className="block text-sm">
                    <label htmlFor="sold-date" className="text-muted font-medium">
                      Sale date <span className="text-red-600 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="sold-date"
                      type="date"
                      aria-invalid={Boolean(soldFieldErrors.soldDate)}
                      aria-describedby={soldFieldErrors.soldDate ? "sold-date-error" : undefined}
                      className={`mt-1 w-full rounded-lg border bg-surface px-3 py-2 text-foreground ${
                        soldFieldErrors.soldDate
                          ? "border-red-500 dark:border-red-400 focus:ring-red-500/30"
                          : "border-border focus:ring-primary/30"
                      } focus:outline-none focus:ring-2`}
                      value={soldDate}
                      onChange={(e) => {
                        setSoldDate(e.target.value);
                        setSoldFieldErrors((prev) => ({ ...prev, soldDate: undefined }));
                        setSoldModalError(null);
                      }}
                      onBlur={() => {
                        const errs = validateSoldForm({
                          soldAmount,
                          soldTo,
                          soldDate,
                          soldComments,
                        });
                        if (errs.soldDate) setSoldFieldErrors((prev) => ({ ...prev, soldDate: errs.soldDate }));
                      }}
                    />
                    {soldFieldErrors.soldDate ? (
                      <p id="sold-date-error" className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                        {soldFieldErrors.soldDate}
                      </p>
                    ) : null}
                  </div>
                  <div className="block text-sm">
                    <label htmlFor="sold-comments" className="text-muted font-medium">
                      Comments (optional)
                    </label>
                    <textarea
                      id="sold-comments"
                      maxLength={SOLD_COMMENTS_MAX}
                      aria-invalid={Boolean(soldFieldErrors.comments)}
                      aria-describedby={
                        soldFieldErrors.comments
                          ? "sold-comments-error"
                          : "sold-comments-count"
                      }
                      className={`mt-1 w-full rounded-lg border bg-surface px-3 py-2 text-foreground min-h-[80px] ${
                        soldFieldErrors.comments
                          ? "border-red-500 dark:border-red-400 focus:ring-red-500/30"
                          : "border-border focus:ring-primary/30"
                      } focus:outline-none focus:ring-2`}
                      value={soldComments}
                      onChange={(e) => {
                        setSoldComments(e.target.value.slice(0, SOLD_COMMENTS_MAX));
                        setSoldFieldErrors((prev) => ({ ...prev, comments: undefined }));
                        setSoldModalError(null);
                      }}
                      onBlur={() => {
                        const errs = validateSoldForm({
                          soldAmount,
                          soldTo,
                          soldDate,
                          soldComments,
                        });
                        if (errs.comments) setSoldFieldErrors((prev) => ({ ...prev, comments: errs.comments }));
                      }}
                      placeholder="Notes about the sale…"
                    />
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                      {soldFieldErrors.comments ? (
                        <p id="sold-comments-error" className="text-xs text-red-600 dark:text-red-400" role="alert">
                          {soldFieldErrors.comments}
                        </p>
                      ) : (
                        <span />
                      )}
                      <p id="sold-comments-count" className="text-xs text-muted tabular-nums ml-auto">
                        {soldComments.length} / {SOLD_COMMENTS_MAX}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap gap-2 justify-end">
                  <button
                    type="button"
                    disabled={sectionSaving}
                    onClick={() => setSoldModalOpen(false)}
                    className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-surface-hover disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sectionSaving}
                    className="rounded-lg bg-amber-600 text-white px-3 py-2 text-sm font-medium hover:bg-amber-700 disabled:opacity-50"
                  >
                    {sectionSaving ? "Saving…" : "Confirm sale"}
                  </button>
                </div>
              </form>
              </div>
            </div>
          )}

          {/* Specifications */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-lg font-semibold text-foreground">Specifications</h2>
              {isAdmin && editingSection !== "specs" && (
                <button type="button" onClick={() => setEditingSection("specs")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted hover:text-foreground hover:bg-surface-hover" aria-label="Edit specifications">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  <span>Edit</span>
                </button>
              )}
            </div>
            {editingSection === "specs" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  saveSectionUpdate({
                    engine: (f.querySelector("[name=engine]") as HTMLInputElement)?.value ?? "",
                    drive: (f.querySelector("[name=drive]") as HTMLInputElement)?.value ?? "",
                    transmission: (f.querySelector("[name=transmission]") as HTMLInputElement)?.value ?? "",
                    fuelType: (f.querySelector("[name=fuelType]") as HTMLInputElement)?.value ?? "",
                    title: (f.querySelector("[name=title]") as HTMLInputElement)?.value ?? "",
                    doors: parseInt((f.querySelector("[name=doors]") as HTMLInputElement)?.value ?? "0", 10) || 0,
                    seats: parseInt((f.querySelector("[name=seats]") as HTMLInputElement)?.value ?? "0", 10) || 0,
                    exterior: (f.querySelector("[name=exterior]") as HTMLInputElement)?.value ?? "",
                    interior: (f.querySelector("[name=interior]") as HTMLInputElement)?.value ?? "",
                    vin: (f.querySelector("[name=vin]") as HTMLInputElement)?.value ?? "",
                    stockNumber: parseInt((f.querySelector("[name=stockNumber]") as HTMLInputElement)?.value ?? "0", 10) || 0,
                  });
                }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
              >
                {(["engine", "drive", "transmission", "fuelType", "title", "doors", "seats", "exterior", "interior", "vin", "stockNumber"] as const).map((key) => (
                  <label key={key} className="flex flex-col gap-1">
                    <span className="text-muted">{key === "stockNumber" ? "Stock #" : key.charAt(0).toUpperCase() + key.slice(1)}</span>
                    <input type={key === "doors" || key === "seats" || key === "stockNumber" ? "number" : "text"} name={key} defaultValue={vehicle[key] ?? ""} className="rounded-lg border border-border bg-surface px-2 py-1.5" />
                  </label>
                ))}
                <div className="sm:col-span-2 flex gap-2 pt-2">
                  <button type="submit" disabled={sectionSaving} className="rounded-lg bg-primary text-white px-3 py-1.5 text-sm font-medium disabled:opacity-50">{sectionSaving ? "Saving…" : "Save"}</button>
                  <button type="button" onClick={() => setEditingSection(null)} className="rounded-lg border border-border px-3 py-1.5 text-sm">Cancel</button>
                </div>
              </form>
            ) : specItems.length > 0 ? (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {specItems.map(({ label, value }) => (
                  <div key={label} className="flex justify-between sm:block gap-2">
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-foreground font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-muted text-sm">No specifications.</p>
            )}
          </section>

          {/* Performance */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-lg font-semibold text-foreground">Performance</h2>
              {isAdmin && editingSection !== "performance" && (
                <button type="button" onClick={() => setEditingSection("performance")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted hover:text-foreground hover:bg-surface-hover" aria-label="Edit performance">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  <span>Edit</span>
                </button>
              )}
            </div>
            {editingSection === "performance" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  const num = (name: string) => parseInt((f.querySelector(`[name=${name}]`) as HTMLInputElement)?.value ?? "0", 10) || 0;
                  saveSectionUpdate({ mpgCity: num("mpgCity"), mpgHighway: num("mpgHighway"), mpgCombined: num("mpgCombined"), horsepower: num("horsepower"), torque: num("torque"), cylinders: num("cylinders") });
                }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
              >
                {(["mpgCity", "mpgHighway", "mpgCombined", "horsepower", "torque", "cylinders"] as const).map((key) => (
                  <label key={key} className="flex flex-col gap-1">
                    <span className="text-muted">{key === "mpgCity" ? "MPG city" : key === "mpgHighway" ? "MPG highway" : key === "mpgCombined" ? "MPG combined" : key.charAt(0).toUpperCase() + key.slice(1)}</span>
                    <input type="number" name={key} defaultValue={vehicle[key] ?? ""} min={0} className="rounded-lg border border-border bg-surface px-2 py-1.5" />
                  </label>
                ))}
                <div className="sm:col-span-2 flex gap-2 pt-2">
                  <button type="submit" disabled={sectionSaving} className="rounded-lg bg-primary text-white px-3 py-1.5 text-sm font-medium disabled:opacity-50">{sectionSaving ? "Saving…" : "Save"}</button>
                  <button type="button" onClick={() => setEditingSection(null)} className="rounded-lg border border-border px-3 py-1.5 text-sm">Cancel</button>
                </div>
              </form>
            ) : perfItems.length > 0 ? (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {perfItems.map(({ label, value }) => (
                  <div key={label} className="flex justify-between sm:block gap-2">
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-foreground font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-muted text-sm">No performance data.</p>
            )}
          </section>

          {/* Description */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-lg font-semibold text-foreground">Description</h2>
              {isAdmin && editingSection !== "description" && (
                <button type="button" onClick={() => setEditingSection("description")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted hover:text-foreground hover:bg-surface-hover" aria-label="Edit description">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  <span>Edit</span>
                </button>
              )}
            </div>
            {editingSection === "description" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = (e.currentTarget.querySelector("[name=description]") as HTMLTextAreaElement)?.value ?? "";
                  saveSectionUpdate({ description: val });
                }}
              >
                <textarea name="description" rows={6} defaultValue={vehicle.description ?? ""} className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm" placeholder="Vehicle description…" />
                <div className="flex gap-2 mt-2">
                  <button type="submit" disabled={sectionSaving} className="rounded-lg bg-primary text-white px-3 py-1.5 text-sm font-medium disabled:opacity-50">{sectionSaving ? "Saving…" : "Save"}</button>
                  <button type="button" onClick={() => setEditingSection(null)} className="rounded-lg border border-border px-3 py-1.5 text-sm">Cancel</button>
                </div>
              </form>
            ) : vehicle.description ? (
              <p className="text-foreground text-sm whitespace-pre-wrap leading-relaxed">{vehicle.description}</p>
            ) : (
              <p className="text-muted text-sm">No description.</p>
            )}
          </section>

          {/* Features */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-lg font-semibold text-foreground">Features</h2>
              {isAdmin && editingSection !== "features" && (
                <button type="button" onClick={() => setEditingSection("features")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted hover:text-foreground hover:bg-surface-hover" aria-label="Edit features">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  <span>Edit</span>
                </button>
              )}
            </div>
            {editingSection === "features" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = (e.currentTarget.querySelector("[name=features]") as HTMLTextAreaElement)?.value ?? "";
                  const features = val.split("\n").map((s) => s.trim()).filter(Boolean);
                  saveSectionUpdate({ features });
                }}
              >
                <textarea name="features" rows={5} defaultValue={(vehicle.features ?? []).join("\n")} className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm" placeholder="One feature per line" />
                <p className="mt-1 text-xs text-muted">One feature per line.</p>
                <div className="flex gap-2 mt-2">
                  <button type="submit" disabled={sectionSaving} className="rounded-lg bg-primary text-white px-3 py-1.5 text-sm font-medium disabled:opacity-50">{sectionSaving ? "Saving…" : "Save"}</button>
                  <button type="button" onClick={() => setEditingSection(null)} className="rounded-lg border border-border px-3 py-1.5 text-sm">Cancel</button>
                </div>
              </form>
            ) : vehicle.features && vehicle.features.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {vehicle.features.map((f, i) => (
                  <li key={i} className="rounded-full bg-surface px-3 py-1.5 text-sm text-foreground">{f}</li>
                ))}
              </ul>
            ) : (
              <p className="text-muted text-sm">No features listed.</p>
            )}
          </section>

          {/* Maintenance records */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-lg font-semibold text-foreground">Maintenance records</h2>
              {isAdmin && editingSection !== "maintenance" && (
                <button type="button" onClick={() => { setEditingSection("maintenance"); setMaintenanceEditRows((vehicle.maintenanceRecords ?? []).length > 0 ? vehicle.maintenanceRecords!.map((r) => ({ date: r.date ?? "", description: r.description ?? "", mileage: r.mileage ?? 0 })) : [{ date: "", description: "", mileage: 0 }]); }} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted hover:text-foreground hover:bg-surface-hover" aria-label="Edit maintenance records">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  <span>Edit</span>
                </button>
              )}
            </div>
            {editingSection === "maintenance" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  const rows = f.querySelectorAll("[data-maintenance-row]");
                  const maintenanceRecords = Array.from(rows).map((row) => {
                    const date = (row.querySelector("[name=date]") as HTMLInputElement)?.value ?? "";
                    const description = (row.querySelector("[name=desc]") as HTMLInputElement)?.value ?? "";
                    const mileage = parseInt((row.querySelector("[name=mileage]") as HTMLInputElement)?.value ?? "0", 10) || 0;
                    return { date, description, mileage };
                  }).filter((r) => r.date || r.description || r.mileage);
                  saveSectionUpdate({ maintenanceRecords });
                  setMaintenanceEditRows(null);
                }}
                className="space-y-3"
              >
                {(maintenanceEditRows ?? (vehicle.maintenanceRecords?.length ? vehicle.maintenanceRecords.map((r) => ({ date: r.date ?? "", description: r.description ?? "", mileage: r.mileage ?? 0 })) : [{ date: "", description: "", mileage: 0 }])).map((rec, i) => (
                  <div key={i} data-maintenance-row className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg border border-border p-3 text-sm">
                    <input type="date" name="date" defaultValue={rec.date?.toString().slice(0, 10)} className="rounded border border-border bg-surface px-2 py-1.5" />
                    <input type="text" name="desc" defaultValue={rec.description} placeholder="Description" className="rounded border border-border bg-surface px-2 py-1.5 sm:col-span-2" />
                    <input type="number" name="mileage" defaultValue={rec.mileage || ""} min={0} placeholder="Mileage" className="rounded border border-border bg-surface px-2 py-1.5" />
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setMaintenanceEditRows((prev) => [...(prev ?? []), { date: "", description: "", mileage: 0 }])} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-hover">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    Add record
                  </button>
                  <button type="submit" disabled={sectionSaving} className="rounded-lg bg-primary text-white px-3 py-1.5 text-sm font-medium disabled:opacity-50">{sectionSaving ? "Saving…" : "Save"}</button>
                  <button type="button" onClick={() => { setEditingSection(null); setMaintenanceEditRows(null); }} className="rounded-lg border border-border px-3 py-1.5 text-sm">Cancel</button>
                </div>
              </form>
            ) : vehicle.maintenanceRecords && vehicle.maintenanceRecords.length > 0 ? (
              <ul className="space-y-2">
                {vehicle.maintenanceRecords.map((rec, i) => (
                  <li key={i} className="rounded-lg border border-border p-3 text-sm">
                    <span className="font-medium text-foreground">{rec.date}</span>
                    <span className="text-muted"> — {rec.description}</span>
                    <span className="text-muted"> ({formatMileage(rec.mileage)})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted text-sm">No maintenance records.</p>
            )}
          </section>

          {/* Internal comments */}
          <section className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-sm font-semibold text-amber-800 dark:text-amber-200">Internal comments</h2>
              {isAdmin && editingSection !== "comments" && (
                <button type="button" onClick={() => setEditingSection("comments")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/30" aria-label="Edit internal comments">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  <span>Edit</span>
                </button>
              )}
            </div>
            {editingSection === "comments" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = (e.currentTarget.querySelector("[name=comments]") as HTMLTextAreaElement)?.value ?? "";
                  saveSectionUpdate({ comments: val });
                }}
              >
                <textarea name="comments" rows={4} defaultValue={vehicle.comments ?? ""} className="w-full rounded-lg border border-amber-300 dark:border-amber-700 bg-surface px-3 py-2 text-sm text-amber-900 dark:text-amber-100" placeholder="Internal notes…" />
                <div className="flex gap-2 mt-2">
                  <button type="submit" disabled={sectionSaving} className="rounded-lg bg-amber-600 text-white px-3 py-1.5 text-sm font-medium disabled:opacity-50">{sectionSaving ? "Saving…" : "Save"}</button>
                  <button type="button" onClick={() => setEditingSection(null)} className="rounded-lg border border-amber-300 dark:border-amber-700 px-3 py-1.5 text-sm text-amber-800 dark:text-amber-200">Cancel</button>
                </div>
              </form>
            ) : vehicle.comments ? (
              <p className="text-sm text-amber-900 dark:text-amber-100 whitespace-pre-wrap">{vehicle.comments}</p>
            ) : (
              <p className="text-sm text-amber-700 dark:text-amber-300">No internal comments.</p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
