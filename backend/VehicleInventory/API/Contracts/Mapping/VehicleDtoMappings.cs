using VehicleInventory.API.Contracts.Responses;
using VehicleInventory.Domain.Models;

namespace VehicleInventory.API.Contracts.Mapping
{
    public static class VehicleDtoMappings
    {
        public static VehicleDto ToDto(this Vehicle vehicle)
            => new()
            {
                Id = vehicle.Id,
                Title = vehicle.Title.ToString(),
                Make = vehicle.Make,
                Model = vehicle.Model,
                Year = vehicle.Year,
                Price = vehicle.Price,
                Mileage = vehicle.Mileage,
                Transmission = vehicle.Transmission.ToString(),
                FuelType = vehicle.FuelType.ToString(),
                Engine = vehicle.Engine,
                Drive = vehicle.Drive.ToString()?.TrimStart('_'),
                VIN = vehicle.VIN,
                Exterior = vehicle.Exterior,
                Interior = vehicle.Interior,
                Doors = vehicle.Doors,
                Seats = vehicle.Seats,
                MpgCity = vehicle.MpgCity,
                MpgHighway = vehicle.MpgHighway,
                MpgCombined = vehicle.MpgCombined,
                Horsepower = vehicle.Horsepower,
                Torque = vehicle.Torque,
                Cylinders = vehicle.Cylinders,
                StockNumber = vehicle.StockNumber,
                Description = vehicle.Description,
                Comments = vehicle.Comments,
                Features = vehicle.Features ?? [],
                ImageUrls = vehicle.ImageUrls ?? [],
                MaintenanceRecords = [.. (vehicle.MaintenanceRecords ?? []).Select(m => m.ToDto())]
            };
    }
}
