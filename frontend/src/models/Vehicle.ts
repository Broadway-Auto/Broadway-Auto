export interface MaintenanceRecordDto {
    date: string;        // Date comes over JSON as ISO string
    description: string;
    mileage: number;
}

export interface VehicleDto {
    id: string;          // Guid becomes string in JSON
    make: string;
    model: string;
    year: number;
    price: number;
    mileage: number;
    transmission: string;
    fuelType: string;
    imageUrls: string[];
    maintenanceRecords: MaintenanceRecordDto[];
}


export type Transmission = "Automatic" | "Manual" | "CVT" | "SemiAutomatic" | "DualClutch";
export type FuelType = "Gasoline" | "Diesel" | "Electric" | "Hybrid" | "Hydrogen";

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
  imageUrls: string[];
  maintenanceRecords: MaintenanceRecord[];
}
