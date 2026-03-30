
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.Domain.Models
{
    /// <summary>
    /// Represents a vehicle in the inventory, including its specifications, pricing, and maintenance records.
    ///     - This is the core domain model for a vehicle listing in our application. It contains all the relevant information about a vehicle, including its make, model, year, price, mileage, transmission type, fuel type, and associated images and maintenance records.
    /// </summary>
    public class Vehicle
    { 
        public Guid Id { get; set; }
        public string? Make { get; set; } = "";
        public string? Model { get; set; } = "";
        public int? Year { get; set; }
        public decimal? Price { get; set; } 
        public int? Mileage { get; set; }
        public string? Engine { get; set; } = "";
        public Transmission? Transmission { get; set; } 
        public Drive? Drive { get; set; }
        public string? VIN { get; set; } = "";
        public string? Exterior { get; set; } = "";
        public string? Interior { get; set; } = "";
        public int? Doors { get; set; }
        public int? Seats { get; set; }
        public int? MpgCity { get; set; }
        public int? MpgHighway { get; set; }
        public int? MpgCombined { get; set; }
        public int? Horsepower { get; set; }
        public int? Torque { get; set; }
        public int? Cylinders { get; set; }
        public int? StockNumber { get; set; }
        public string? Description { get; set; } = "";
        public string? Comments { get; set; } = "";
        public List<string>? Features { get; set; } = [];
        public FuelType? FuelType { get; set; }
        public Title? Title { get; set; }
        public List<string>? ImageUrls { get; set; } = [];
        public List<MaintenanceRecord>? MaintenanceRecords { get; set; } = [];
        /// <summary>When true, vehicle is marked as sold/archived and excluded from public listing by default.</summary>
        public bool IsArchived { get; set; }
        public decimal? SoldPrice { get; set; }
        public string? SoldTo { get; set; }
        public DateTime? SoldDate { get; set; }
        public string? SoldComments { get; set; }

        public int ViewCount { get; set; }

        public int SaveCount { get; set; }
    }
}