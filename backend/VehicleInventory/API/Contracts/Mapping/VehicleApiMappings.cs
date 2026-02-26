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
                FuelType = vehicle.FuelType?.ToString(),
                ImageUrls = vehicle.ImageUrls?.ToList(),
                MaintenanceRecords = vehicle.MaintenanceRecords?
                    .Select(m => new MaintenanceRecordDto
                    {
                        Date = m.Date,
                        Description = m.Description,
                        Mileage = m.Mileage
                    }).ToList(),
                Title = vehicle.Title.ToString(),
                Engine = vehicle.Engine,
                Drive = vehicle.Drive.ToString(),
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
                Features = vehicle.Features?.ToList()

            };
    }
}
