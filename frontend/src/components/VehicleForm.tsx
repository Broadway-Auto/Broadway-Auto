"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { CreateVehicleRequest, CreateMaintenanceRequest } from "../models/CreateVehicleRequest";
import { createVehicle, uploadVehicleImages } from "../lib/vehicleApi";

const TRANSMISSION_OPTIONS = ["Automatic", "Manual", "CVT", "SemiAutomatic", "DualClutch"] as const;
const FUEL_OPTIONS = ["Gasoline", "Diesel", "Electric", "Hybrid", "Hydrogen"] as const;
const DRIVE_OPTIONS = ["FWD", "RWD", "AWD", "4WD"] as const;

const defaultForm: CreateVehicleRequest = {
  make: "",
  model: "",
  year: new Date().getFullYear(),
  price: 0,
  mileage: 0,
  transmission: "",
  fuelType: "",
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

export default function VehicleForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<CreateVehicleRequest>(defaultForm);
  const [featuresText, setFeaturesText] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
  const [imageUploadProgress, setImageUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function update<K extends keyof CreateVehicleRequest>(field: K, value: CreateVehicleRequest[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSubmitError(null);
  }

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

  async function handleImageFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setImageUploadError(null);
    setImageUploading(true);
    setImageUploadProgress(null);
    try {
      const urls = await uploadVehicleImages(Array.from(files), (current, total) => {
        setImageUploadProgress({ current, total });
      });
      update("imageUrls", [...(form.imageUrls ?? []), ...urls]);
    } catch (err) {
      setImageUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setImageUploading(false);
      setImageUploadProgress(null);
      e.target.value = "";
      fileInputRef.current?.value && (fileInputRef.current.value = "");
    }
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
      drive: form.drive || "",
      vin: form.vin || "",
      exterior: form.exterior || "",
      interior: form.interior || "",
      description: form.description || "",
      comments: form.comments || "",
    };
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      await createVehicle(buildPayload());
      router.push("/");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to create vehicle");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-4xl space-y-8">
      <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Add Vehicle</h2>

      {submitError && (
        <p className="text-red-600 dark:text-red-400 text-sm">{submitError}</p>
      )}

      {/* Basics */}
      <section className="space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Basics
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Make">
            <input
              className={inputClass}
              placeholder="e.g. Toyota"
              value={form.make}
              onChange={(e) => update("make", e.target.value)}
            />
          </Field>
          <Field label="Model">
            <input
              className={inputClass}
              placeholder="e.g. Camry"
              value={form.model}
              onChange={(e) => update("model", e.target.value)}
            />
          </Field>
          <Field label="Year">
            <input
              type="number"
              className={inputClass}
              value={form.year || ""}
              onChange={(e) => update("year", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Price">
            <input
              type="number"
              className={inputClass}
              placeholder="0"
              value={form.price || ""}
              onChange={(e) => update("price", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Mileage">
            <input
              type="number"
              className={inputClass}
              placeholder="0"
              value={form.mileage ?? ""}
              onChange={(e) => update("mileage", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Stock number">
            <input
              type="number"
              className={inputClass}
              placeholder="0"
              value={form.stockNumber ?? ""}
              onChange={(e) => update("stockNumber", Number(e.target.value) || 0)}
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
              placeholder="e.g. 2.5L I4"
              value={form.engine ?? ""}
              onChange={(e) => update("engine", e.target.value || "")}
            />
          </Field>
          <Field label="VIN">
            <input
              className={inputClass}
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
              placeholder="e.g. Pearl White"
              value={form.exterior ?? ""}
              onChange={(e) => update("exterior", e.target.value || "")}
            />
          </Field>
          <Field label="Interior color">
            <input
              className={inputClass}
              placeholder="e.g. Black"
              value={form.interior ?? ""}
              onChange={(e) => update("interior", e.target.value || "")}
            />
          </Field>
          <Field label="Doors">
            <input
              type="number"
              className={inputClass}
              min={0}
              value={form.doors ?? ""}
              onChange={(e) => update("doors", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Seats">
            <input
              type="number"
              className={inputClass}
              min={0}
              value={form.seats ?? ""}
              onChange={(e) => update("seats", Number(e.target.value) || 0)}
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
              type="number"
              className={inputClass}
              min={0}
              value={form.mpgCity ?? ""}
              onChange={(e) => update("mpgCity", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="MPG highway">
            <input
              type="number"
              className={inputClass}
              min={0}
              value={form.mpgHighway ?? ""}
              onChange={(e) => update("mpgHighway", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="MPG combined">
            <input
              type="number"
              className={inputClass}
              min={0}
              value={form.mpgCombined ?? ""}
              onChange={(e) => update("mpgCombined", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Horsepower">
            <input
              type="number"
              className={inputClass}
              min={0}
              value={form.horsepower ?? ""}
              onChange={(e) => update("horsepower", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Torque (lb-ft)">
            <input
              type="number"
              className={inputClass}
              min={0}
              value={form.torque ?? ""}
              onChange={(e) => update("torque", Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Cylinders">
            <input
              type="number"
              className={inputClass}
              min={0}
              value={form.cylinders ?? ""}
              onChange={(e) => update("cylinders", Number(e.target.value) || 0)}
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
            className={inputClass + " min-h-[80px]"}
            placeholder="Vehicle description"
            value={form.description ?? ""}
            onChange={(e) => update("description", e.target.value || "")}
          />
        </Field>
        <Field label="Comments">
          <textarea
            className={inputClass + " min-h-[60px]"}
            placeholder="Internal comments"
            value={form.comments ?? ""}
            onChange={(e) => update("comments", e.target.value || "")}
          />
        </Field>
        <Field label="Features (comma or newline separated)">
          <textarea
            className={inputClass + " min-h-[60px]"}
            placeholder="e.g. Heated seats, Sunroof, Backup camera"
            value={featuresText}
            onChange={(e) => setFeaturesText(e.target.value)}
            onBlur={syncFeaturesFromText}
          />
        </Field>
      </section>

      {/* Vehicle images: upload from device (mobile/PC) or paste URL */}
      <section className="space-y-4">
        <h3 className="text-lg font-medium text-neutral-800 dark:text-neutral-200 border-b border-neutral-200 dark:border-neutral-700 pb-2">
          Vehicle images
        </h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Upload from your device (camera or gallery on mobile, file picker on PC) or paste an image URL below.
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
            className={inputClass + " flex-1 min-w-[200px]"}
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
          <ul className="flex flex-wrap gap-3">
            {form.imageUrls.map((url, i) => (
              <li key={i} className="relative group">
                <div className="w-24 h-24 rounded-lg border border-neutral-200 dark:border-neutral-600 overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </div>
                <button
                  type="button"
                  onClick={() => removeImageUrl(i)}
                  className="absolute top-1 right-1 rounded bg-red-500/90 text-white text-xs px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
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
        {submitting ? "Creating…" : "Create vehicle"}
      </button>
    </form>
  );
}

function MaintenanceRecordEntry({ onAdd }: { onAdd: (r: CreateMaintenanceRequest) => void }) {
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [mileage, setMileage] = useState("");

  function handleAdd() {
    if (!date || !description.trim()) return;
    onAdd({
      date,
      description: description.trim(),
      mileage: Number(mileage) || 0,
    });
    setDate("");
    setDescription("");
    setMileage("");
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <input
        type="date"
        className={inputClass + " w-40"}
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <input
        className={inputClass + " flex-1 min-w-[120px]"}
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <input
        type="number"
        className={inputClass + " w-28"}
        placeholder="Mileage"
        value={mileage}
        onChange={(e) => setMileage(e.target.value)}
      />
      <button type="button" onClick={handleAdd} className="rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2 text-sm">
        Add record
      </button>
    </div>
  );
}
