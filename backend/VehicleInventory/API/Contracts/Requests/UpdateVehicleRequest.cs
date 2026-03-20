using System.ComponentModel.DataAnnotations;
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.API.Contracts.Requests
{
    public class UpdateVehicleRequest
    { 
        public string? Title { get; set; }
        public string? Make { get; set; }
         
        public string? Model { get; set; }

        [Range(1886, 2100)]
        public int? Year { get; set; }

        public decimal? Price { get; set; } 
        public int? Mileage { get; set; }
        public string? Transmission { get; set; }
        public string? FuelType { get; set; }

        public string? Engine { get; set; }
        public string? Drive { get; set; }
        public string? VIN { get; set; }
        public string? Exterior { get; set; }
        public string? Interior { get; set; }
        public int? Doors { get; set; }
        public int? Seats { get; set; }
        public int? MpgCity { get; set; }
        public int? MpgHighway { get; set; }
        public int? MpgCombined { get; set; }
        public int? Horsepower { get; set; }
        public int? Torque { get; set; }
        public int? Cylinders { get; set; }
        public int? StockNumber { get; set; }
        public string? Description { get; set; }
        public string? Comments { get; set; }
        public List<string>? Features { get; set; }
        public List<string>? ImageUrls { get; set; }

        public List<UpdateMaintenanceRequest>? MaintenanceRecords { get; set; }
        public bool? IsArchived { get; set; }
        public decimal? SoldPrice { get; set; }
        public string? SoldTo { get; set; }
        public DateTime? SoldDate { get; set; }
        public string? SoldComments { get; set; }
    }
}