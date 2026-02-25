"use client";

import { useEffect, useState } from "react";
import { Vehicle } from "../models/Vehicle";
import { getVehicles } from "../lib/vehicleApi";
import Link from "next/link";

export default function VehicleList() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    getVehicles().then(setVehicles);
  }, []);

  return (
    <div>
      <h1>Vehicle Inventory</h1>

      <Link href="/create">Add Vehicle</Link>

      {vehicles.map(v => (
        <div key={v.id}>
          <h3>{v.year} {v.make} {v.model}</h3>
          <p>${v.price} — {v.mileage} miles</p>
        </div>
      ))}
    </div>
  );
}
