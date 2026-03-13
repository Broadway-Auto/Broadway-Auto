"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { VehicleDto } from "../../../models/Vehicle";
import { getVehicle, deleteVehicle } from "../../../lib/vehicleApi";
import { submitContactInquiry } from "../../../lib/contactApi";
import VehicleImageCarousel from "../../../components/VehicleImageCarousel";
import { useAuth } from "../../../components/AuthProvider";
import { useFavorites } from "../../../components/FavoritesProvider";

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatMileage(n: number) {
  return new Intl.NumberFormat("en-US").format(n) + " mi";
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
        className="absolute inset-0 bg-black/50 dark:bg-black/60 backdrop-blur-sm"
        aria-label="Close"
      />
      <div
        className="relative w-full max-w-md rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-title"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-700 px-4 py-3">
          <h2 id="contact-title" className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Contact us
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            About: <span className="font-medium text-neutral-700 dark:text-neutral-300">{vehicleTitle}</span>
          </p>
          <div>
            <label htmlFor="contact-name" className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Name <span className="text-neutral-400 font-normal">(optional)</span>
            </label>
            <input
              id="contact-name"
              type="text"
              name="name"
              autoComplete="name"
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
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
                    className="rounded-full border-neutral-400 text-primary cursor-pointer"
                  />
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">{method}</span>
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
              <label htmlFor="contact-phone" className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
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
                className={`w-full rounded-lg border px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-800 ${
                  errors.phone ? "border-red-500 dark:border-red-400" : "border-neutral-300 dark:border-neutral-600"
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
              <label htmlFor="contact-email" className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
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
                className={`w-full rounded-lg border px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-800 ${
                  errors.email ? "border-red-500 dark:border-red-400" : "border-neutral-300 dark:border-neutral-600"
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
            <label htmlFor="contact-timeframe" className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Best time to contact <span className="text-red-500 dark:text-red-400">*</span>
            </label>
            <select
              id="contact-timeframe"
              name="timeframe"
              onFocus={() => clearError("timeframe")}
              onBlur={validateTimeframeOnBlur}
              className={`w-full rounded-lg border px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-800 ${
                errors.timeframe ? "border-red-500 dark:border-red-400" : "border-neutral-300 dark:border-neutral-600"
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
            <label htmlFor="contact-message" className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Message <span className="text-neutral-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={3}
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 resize-none"
              placeholder="Any questions or notes…"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-600 px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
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
  const [vehicle, setVehicle] = useState<VehicleDto | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const handleEscape = useCallback(() => {
    if (contactOpen) {
      setContactOpen(false);
    } else if (lightboxOpen) {
      setLightboxOpen(false);
    } else {
      router.push("/");
    }
  }, [contactOpen, lightboxOpen, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleEscape();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleEscape]);

  useEffect(() => {
    if (contactOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [contactOpen]);

  useEffect(() => {
    if (!id) return; 
    getVehicle(id)
      .then(setVehicle)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicle"));
  }, [id]);

  if (error) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 px-4 py-3">
          {error}
        </div>
        <Link href="/" className="mt-4 inline-block text-neutral-600 dark:text-neutral-400 hover:underline">← Back to inventory</Link>
      </main>
    );
  }

  if (!vehicle) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <p className="text-neutral-500 dark:text-neutral-400">Loading…</p>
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
    const wasFavorite = isFavorite(vehicle.id);
    toggleFavorite(vehicle.id);
    setToastMessage(wasFavorite ? "Removed from saved" : "Saved");
    setTimeout(() => setToastMessage(null), 2000);
  }

  return (
    <main className="min-h-screen bg-neutral-50/50 dark:bg-neutral-950/50">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link href="/" className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Back to inventory
          </Link>
          {isAdmin && (
            <div className="flex items-center gap-3">
              <Link
                href={`/vehicle/${id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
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
                  <span className="text-neutral-600 dark:text-neutral-400">Remove this vehicle?</span>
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
                    className="rounded border border-neutral-300 dark:border-neutral-600 px-2 py-1 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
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
          {/* Headline: title, price, mileage */}
          <section>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
              {title}
            </h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-4">
              <span className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">{formatPrice(vehicle.price)}</span>
              <span className="text-neutral-500 dark:text-neutral-400">{formatMileage(vehicle.mileage)}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 relative">
              {/* Toast: centered just above the buttons */}
              {toastMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute left-1/2 bottom-full -translate-x-1/2 -translate-y-2 z-50 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-lg px-4 py-3 text-sm font-medium text-neutral-800 dark:text-neutral-100 toast-notification whitespace-nowrap"
                >
                  {toastMessage}
                </div>
              )}
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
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
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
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

          {/* Specifications */}
          {specItems.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Specifications</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {specItems.map(({ label, value }) => (
                  <div key={label} className="flex justify-between sm:block gap-2">
                    <dt className="text-neutral-500 dark:text-neutral-400">{label}</dt>
                    <dd className="text-neutral-900 dark:text-neutral-100 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Performance */}
          {perfItems.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Performance</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {perfItems.map(({ label, value }) => (
                  <div key={label} className="flex justify-between sm:block gap-2">
                    <dt className="text-neutral-500 dark:text-neutral-400">{label}</dt>
                    <dd className="text-neutral-900 dark:text-neutral-100 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Description */}
          {vehicle.description && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-3">Description</h2>
              <p className="text-neutral-700 dark:text-neutral-300 text-sm whitespace-pre-wrap leading-relaxed">{vehicle.description}</p>
            </section>
          )}

          {/* Features */}
          {vehicle.features && vehicle.features.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-3">Features</h2>
              <ul className="flex flex-wrap gap-2">
                {vehicle.features.map((f, i) => (
                  <li key={i} className="rounded-full bg-neutral-200 dark:bg-neutral-700 px-3 py-1.5 text-sm text-neutral-800 dark:text-neutral-200">{f}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Maintenance records */}
          {vehicle.maintenanceRecords && vehicle.maintenanceRecords.length > 0 && (
            <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 p-6">
              <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-3">Maintenance records</h2>
              <ul className="space-y-2">
                {vehicle.maintenanceRecords.map((rec, i) => (
                  <li key={i} className="rounded-lg border border-neutral-200 dark:border-neutral-600 p-3 text-sm">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">{rec.date}</span>
                    <span className="text-neutral-500 dark:text-neutral-400"> — {rec.description}</span>
                    <span className="text-neutral-500 dark:text-neutral-400"> ({formatMileage(rec.mileage)})</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Internal comments */}
          {vehicle.comments && (
            <section className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-6">
              <h2 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-2">Internal comments</h2>
              <p className="text-sm text-amber-900 dark:text-amber-100 whitespace-pre-wrap">{vehicle.comments}</p>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
