"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createVehicle } from "../lib/vehicleApi";
import { CreateVehicleRequest } from "../models/CreateVehicleRequest";

export default function CreateVehiclePage() {
   // const navigate = useNavigate();
   const router = useRouter();

   const [errors, setErrors] = useState<string[]>([]);

   function validate(): string[] {
      const e: string[] = [];

      if (!form.make.trim()) e.push("Make is required");
      if (!form.model.trim()) e.push("Model is required");
      if (form.year < 1886 || form.year > new Date().getFullYear() + 1)
         e.push("Year is invalid");
      if (form.price <= 0) e.push("Price must be greater than 0");
      if (form.mileage < 0) e.push("Mileage cannot be negative");

      return e;
   }

   const [form, setForm] = useState<CreateVehicleRequest>({
      make: "",
      model: "",
      year: new Date().getFullYear(),
      price: 0,
      mileage: 0,
      transmission: "Automatic" as CreateVehicleRequest["transmission"],
      fuelType: "Gasoline" as CreateVehicleRequest["fuelType"],
      title: "Clean" as CreateVehicleRequest["title"],
      imageUrls: [],
      engine: "",
      drive: "FWD" as CreateVehicleRequest["drive"],
      vin: "",
      exterior: "",
      interior: "",
      doors: 0,
      seats: 0,
      features: [],
      description: "",
      comments: "",
      maintenanceRecords: [],
      cylinders: 0,
      stockNumber: 0,
      mpgCity: 0,
      mpgHighway: 0,
      mpgCombined: 0,
      horsepower: 0,
      torque: 0,
   });

   const update = <K extends keyof CreateVehicleRequest>(
      field: K,
      value: CreateVehicleRequest[K]
   ) => {
      setForm(prev => ({ ...prev, [field]: value }));
   };


   const submit = async (e: React.SubmitEvent) => {
      e.preventDefault();

      const validateErrors = validate();
      if (validateErrors.length > 0) {
         setErrors(validateErrors);
         return;
      }
      setErrors([]);

      await createVehicle(form);
      // navigate("/"); // go back to list
      router.push("/");
   };

   return ( 
      <form onSubmit={submit}>
         {errors.length > 0 && (
            <div style={{ color: "red" }}>
               <ul>
                  {errors.map(err => <li key={err}>{err}</li>)}
               </ul>
            </div>
         )}
         <h2>Add Vehicle</h2>

         <input placeholder="Make"
            value={form.make}
            onChange={e => update("make", e.target.value)}
         />

         <input placeholder="Model"
            value={form.model}
            onChange={e => update("model", e.target.value)}
         />

         <input type="number"
            placeholder="Year"
            value={form.year}
            onChange={e => update("year", Number(e.target.value))}
         />

         <input type="number"
            placeholder="Price"
            value={form.price}
            onChange={e => update("price", Number(e.target.value))}
         />

         <input type="number"
            placeholder="Mileage" 
            value={form.mileage}
            onChange={e => update("mileage", Number(e.target.value))}
         />

         <select
            value={form.transmission}
            onChange={e => update("transmission", e.target.value as CreateVehicleRequest["transmission"])}
         >
            <option>Automatic</option>
            <option>Manual</option>
            <option>CVT</option>
            <option>SemiAutomatic</option>
            <option>DualClutch</option>
            
         </select>

         <select
            value={form.fuelType}
            onChange={e => update("fuelType", e.target.value as CreateVehicleRequest["fuelType"])}
         >
            <option>Gasoline</option>
            <option>Diesel</option>
            <option>Electric</option>
            <option>Hybrid</option>
            <option>Hydrogen</option>
         </select>

         <button type="submit" color="yellow">Create</button>
      </form>
   );
}
