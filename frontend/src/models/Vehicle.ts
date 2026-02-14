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
