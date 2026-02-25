"use client";

import { useEffect, useState } from "react";
import { VehicleDto } from "../models/Vehicle";
import { getVehicles } from "../lib/vehicleApi";
import Link from "next/link";

type VehicleListProps = {
  /** When false, hides the "Add Vehicle" link (e.g. when used on the create page). Default true. */
  showAddLink?: boolean;
  /** Optional title. Default is "Vehicle Inventory". */
  title?: string;
};

export default function VehicleList({ showAddLink = true, title = "Vehicle Inventory" }: VehicleListProps) {
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    getVehicles()
      .then(setVehicles)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load vehicles"));
  }, []);

  return (
    <div>
      <h1>{title}</h1>

      {showAddLink && <Link href="/create">Add Vehicle</Link>}

      {error && (
        <p style={{ color: "crimson" }}>
          {error} — make sure the backend is running (e.g. <code>dotnet run</code> in backend/VehicleInventory).
        </p>
      )}

      {!error && vehicles.map(v => (
        <div key={v.id}>
          <h3>{v.year} {v.make} {v.model}</h3>
          <p>${v.price} — {v.mileage} miles</p>
        </div>
      ))}
    </div>
  );
}
