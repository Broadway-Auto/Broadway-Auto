"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreateVehicleRequest } from "../models/CreateVehicleRequest";
import { createVehicle } from "../lib/vehicleApi";

export default function VehicleForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<CreateVehicleRequest>({
    make: "",
    model: "",
    year: new Date().getFullYear(),
    price: 0,
    mileage: 0,
    transmission: "Automatic",
    fuelType: "Gasoline",
    imageUrls: []
  });

  function update<K extends keyof CreateVehicleRequest>(
    field: K,
    value: CreateVehicleRequest[K]
  ) {
    setForm(prev => ({ ...prev, [field]: value }));
    setSubmitError(null);
  }

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      await createVehicle(form);
      router.push("/");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to create vehicle");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-md space-y-4">
      <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Add Vehicle</h2>

      {submitError && (
        <p className="text-red-600 dark:text-red-400 mb-4 text-sm">{submitError}</p>
      )}

      <input placeholder="Make"
        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500"
        onChange={e => update("make", e.target.value)} />

      <input placeholder="Model"
        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500"
        onChange={e => update("model", e.target.value)} />

      <input type="number" placeholder="Year"
        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500"
        onChange={e => update("year", Number(e.target.value))} />

      <input type="number" placeholder="Price"
        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500"
        onChange={e => update("price", Number(e.target.value))} />

      <input type="number" placeholder="Mileage"
        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500"
        onChange={e => update("mileage", Number(e.target.value))} />

      <select
        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500"
        onChange={e => update("transmission", e.target.value as CreateVehicleRequest["transmission"])}
      >
        <option>Automatic</option>
        <option>Manual</option>
        <option>CVT</option>
        <option>SemiAutomatic</option>
        <option>DualClutch</option>
      </select>

      <select
        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-500"
        onChange={e => update("fuelType", e.target.value as CreateVehicleRequest["fuelType"])}
      >
        <option>Gasoline</option>
        <option>Diesel</option>
        <option>Electric</option>
        <option>Hybrid</option>
        <option>Hydrogen</option>
      </select>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-sm font-medium text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-colors"
      >
        {submitting ? "Creating…" : "Create"}
      </button>
    </form>
  );
}
