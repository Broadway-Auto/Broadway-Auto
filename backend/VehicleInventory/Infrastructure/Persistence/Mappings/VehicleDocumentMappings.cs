using VehicleInventory.API.Contracts.Mapping;
using VehicleInventory.Domain.Models;
using VehicleInventory.Domain.Models.Enums;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Persistence.Mappings
{

    public static class VehicleDocumentMappings
    {
        public static Vehicle ToDomain(this VehicleDocument doc)
        {
            var vehicle = new Vehicle(
                doc.Id,
                doc.Make,
                doc.Model,
                doc.Year,
                doc.Price,
                doc.Mileage,
                Enum.Parse<Transmission>(doc.Transmission, true),
                Enum.Parse<FuelType>(doc.FuelType, true),
                doc.ImageUrls,
                doc.MaintenanceRecords?.Select(x => x.ToDomain()).ToList()
            );
            vehicle.Engine = doc.Engine;
            vehicle.Drive = string.IsNullOrEmpty(doc.Drive) ? default : ParseDrive(doc.Drive);
            vehicle.VIN = doc.VIN;
            vehicle.Exterior = doc.Exterior;
            vehicle.Interior = doc.Interior;
            vehicle.Doors = doc.Doors;
            vehicle.Seats = doc.Seats;
            vehicle.mpgCity = doc.MpgCity;
            vehicle.mpgHighway = doc.MpgHighway;
            vehicle.MpgCombined = doc.MpgCombined;
            vehicle.Horsepower = doc.Horsepower;
            vehicle.Torque = doc.Torque;
            vehicle.Cylinders = doc.Cylinders;
            vehicle.StockNumber = doc.StockNumber;
            vehicle.Description = doc.Description;
            vehicle.Comments = doc.Comments;
            vehicle.Features = doc.Features ?? [];
            return vehicle;
        }

        private static Drive ParseDrive(string value)
        {
            if (string.IsNullOrWhiteSpace(value)) return default;
            var normalized = value.Trim().ToUpperInvariant();
            if (normalized == "4WD") return Drive._4WD;
            return Enum.Parse<Drive>(normalized, true);
        }

        public static VehicleDocument ToDocument(this Vehicle domain)
            => new VehicleDocument
            {
                Id = domain.Id,
                Make = domain.Make,
                Model = domain.Model,
                Year = domain.Year,
                Price = domain.Price,
                Mileage = domain.Mileage,
                Transmission = domain.Transmission.ToString(),
                FuelType = domain.FuelType.ToString(),
                Engine = domain.Engine,
                Drive = domain.Drive.ToString().TrimStart('_'),
                VIN = domain.VIN,
                Exterior = domain.Exterior,
                Interior = domain.Interior,
                Doors = domain.Doors,
                Seats = domain.Seats,
                MpgCity = domain.mpgCity,
                MpgHighway = domain.mpgHighway,
                MpgCombined = domain.MpgCombined,
                Horsepower = domain.Horsepower,
                Torque = domain.Torque,
                Cylinders = domain.Cylinders,
                StockNumber = domain.StockNumber,
                Description = domain.Description,
                Comments = domain.Comments,
                Features = domain.Features ?? [],
                ImageUrls = domain.ImageUrls ?? [],
                MaintenanceRecords = domain.MaintenanceRecords?
                    .Select(x => x.ToDocument()).ToList() ?? [],
                UpdatedUtc = DateTime.UtcNow
            };
    }
}
