export interface MaintenanceRecordDto {
  date: string; // ISO date string from API
  description: string;
  mileage: number;
}

export interface VehicleDto {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  transmission: string;
  fuelType: string;
  title?: string;
  engine: string;
  drive: string;
  vin: string;
  exterior: string;
  interior: string;
  doors: number;
  seats: number;
  mpgCity: number;
  mpgHighway: number;
  mpgCombined: number;
  horsepower: number;
  torque: number;
  cylinders: number;
  stockNumber: number;
  description: string;
  comments: string;
  features: string[];
  imageUrls: string[];
  maintenanceRecords: MaintenanceRecordDto[];
  isArchived?: boolean;
  soldPrice?: number | null;
  soldTo?: string | null;
  soldDate?: string | null;
  soldComments?: string | null;
  /** Public detail views (one increment per vehicle per browser page load / SPA session on the client). */
  viewCount?: number;
  /** Distinct visitors who saved this listing (server-tracked). */
  saveCount?: number;
}

export type Transmission = "Automatic" | "Manual" | "CVT" | "SemiAutomatic" | "DualClutch";
export type FuelType = "Gasoline" | "Diesel" | "Electric" | "Hybrid" | "Hydrogen";
export type Drive = "FWD" | "RWD" | "AWD" | "4WD";

export interface MaintenanceRecord {
  date: string;
  description: string;
  mileage: number;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  transmission: Transmission;
  fuelType: FuelType;
  engine: string;
  drive: Drive;
  vin: string;
  exterior: string;
  interior: string;
  doors: number;
  seats: number;
  mpgCity: number;
  mpgHighway: number;
  mpgCombined: number;
  horsepower: number;
  torque: number;
  cylinders: number;
  stockNumber: number;
  description: string;
  comments: string;
  features: string[];
  imageUrls: string[];
  maintenanceRecords: MaintenanceRecord[];
  isArchived?: boolean;
  soldPrice?: number | null;
  soldTo?: string | null;
  soldDate?: string | null;
  soldComments?: string | null;
}
