
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.Domain.Models
{
    /// <summary>
    /// Represents a vehicle in the inventory, including its specifications, pricing, and maintenance records.
    ///     - This is the core domain model for a vehicle listing in our application. It contains all the relevant information about a vehicle, including its make, model, year, price, mileage, transmission type, fuel type, and associated images and maintenance records.
    /// </summary>
    public class Vehicle(
        Guid id,
        string make,
        string model,
        int year,
        decimal price,
        int mileage,
        Transmission transmission,
        FuelType fuelType,
        List<string>? imageUrls = null,
        List<MaintenanceRecord>? maintenanceRecords = null)
    { 
        public Guid Id { get; set; } = id;
        public string Make { get; set; } = make;
        public string Model { get; set; } = model;
        public int Year { get; set; } = year;
        public decimal Price { get; set; } = price;
        public int Mileage { get; set; } = mileage;
        public Transmission Transmission { get; set; } = transmission;
        public FuelType FuelType { get; set; } = fuelType;

        public List<string> ImageUrls { get; set; } = imageUrls ?? [];
        public List<MaintenanceRecord> MaintenanceRecords { get; set; } = maintenanceRecords ?? [];

    }
}