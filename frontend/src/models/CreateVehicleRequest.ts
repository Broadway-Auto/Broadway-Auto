export interface CreateMaintenanceRequest {
  date: string; // ISO date string
  description: string;
  mileage: number;
}

export interface CreateVehicleRequest {
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  transmission: string; // API expects string, e.g. "Automatic"
  fuelType: string; // API expects string, e.g. "Gasoline"
  title: string; // API expects string, e.g. "Clean", "Salvage"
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
  description?: string;
  comments: string;
  features: string[];
  imageUrls: string[];
  maintenanceRecords: CreateMaintenanceRequest[];
  isArchived?: boolean;
  soldPrice?: number | null;
  soldTo?: string | null;
  soldDate?: string | null;
  soldComments?: string | null;
}
