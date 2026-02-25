// export type Transmission = "Automatic" | "Manual" | "CVT" | "SemiAutomatic" | "DualClutch";
// export type FuelType = "Gasoline" | "Diesel" | "Electric" | "Hybrid" | "Hydrogen";

// export interface CreateVehicleRequest {
//   make: string;
//   model: string;
//   year: number;
//   price: number;
//   mileage: number;
//   transmission: Transmission;
//   fuelType: FuelType;
//   imageUrls: string[];
// }

import { FuelType, Transmission } from "./Vehicle";

export interface CreateVehicleRequest {
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  transmission: Transmission;
  fuelType: FuelType;
  imageUrls: string[];
}