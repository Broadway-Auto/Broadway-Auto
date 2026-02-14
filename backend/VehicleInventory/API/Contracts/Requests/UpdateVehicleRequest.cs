using System.ComponentModel.DataAnnotations;
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.API.Contracts.Requests
{
    public class UpdateVehicleRequest
    { 
        public string? Make { get; set; } = default!;
         
        public string? Model { get; set; } = default!;

        [Range(1886, 2100)]
        public int? Year { get; set; } = default!;

        public decimal? Price { get; set; } 
        public int? Mileage { get; set; }
        public string Transmission { get; set; } = "";
        public string FuelType { get; set; } = "";

        public List<string>? ImageUrls { get; set; } = [];

        public List<UpdateMaintenanceRequest>? MaintenanceRecords { get; set; }
    }
}