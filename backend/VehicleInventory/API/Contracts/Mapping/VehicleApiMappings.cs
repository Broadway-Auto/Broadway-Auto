using VehicleInventory.API.Contracts.Responses;
using VehicleInventory.Domain.Models;

namespace VehicleInventory.API.Contracts.Mapping
{
    public static class VehicleApiMappings
    {
        public static VehicleDto ToDto(this Vehicle vehicle)
            => new()
            {
                Id = vehicle.Id,
                Make = vehicle.Make,
                Model = vehicle.Model,
                Year = vehicle.Year,
                Price = vehicle.Price,
                Mileage = vehicle.Mileage,
                Transmission = vehicle.Transmission.ToString(),
                FuelType = vehicle.FuelType.ToString(),
                ImageUrls = vehicle.ImageUrls.ToList(),
                MaintenanceRecords = vehicle.MaintenanceRecords
                    .Select(m => new MaintenanceRecordDto
                    {
                        Date = m.Date,
                        Description = m.Description,
                        Mileage = m.Mileage
                    }).ToList()
            };
    }
}
