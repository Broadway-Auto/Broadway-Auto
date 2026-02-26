import { MaintenanceRecord } from "../models/Vehicle";


export interface Vehicle {
  id: number;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  images: string[];
  transmission: string;
  fuelType: string;
  title?: string;
  description: string;
  comments: string;
  features: string[];
  maintenanceRecords: MaintenanceRecord[];
  cylinders: number;
  stockNumber: number;
  mpgCity: number;
  mpgHighway: number;
  mpgCombined: number;
  horsepower: number;
  torque: number;
  
}
