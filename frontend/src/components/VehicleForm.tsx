"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreateVehicleRequest } from "../models/CreateVehicleRequest";
import { createVehicle } from "../lib/vehicleApi";
import { Vehicle } from "../models/Vehicle";

export default function VehicleForm() {
  const router = useRouter();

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
  }

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    await createVehicle(form);
    router.push("/");
  }

  return (
    <form onSubmit={submit}>
      <h2>Add Vehicle</h2>

      <input placeholder="Make"
        onChange={e => update("make", e.target.value)} />

      <input placeholder="Model"
        onChange={e => update("model", e.target.value)} />

      <input type="number" placeholder="Year"
        onChange={e => update("year", Number(e.target.value))} />

      <input type="number" placeholder="Price"
        onChange={e => update("price", Number(e.target.value))} />

      <input type="number" placeholder="Mileage"
        onChange={e => update("mileage", Number(e.target.value))} />

      <select onChange={e => update("transmission", e.target.value as Vehicle["transmission"])}>
        <option>Automatic</option>
        <option>Manual</option>
         <option>CVT</option>
         <option>SemiAutomatic</option>
         <option>DualClutch</option>

      </select>

      <select onChange={e => update("fuelType", e.target.value as Vehicle["fuelType"])}>
        <option>Gasoline</option>
        <option>Diesel</option>
        <option>Electric</option>
        <option>Hybrid</option>
         <option>Hydrogen</option>

      </select>

      <button type="submit" color="green">Create</button>
    </form>
  );
}
