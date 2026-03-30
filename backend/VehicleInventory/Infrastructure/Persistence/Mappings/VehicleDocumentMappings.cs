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
            var vehicle = new Vehicle
            {
                Id = doc.Id,
                Title =  Enum.TryParse<Title>(doc.Title, true, out var title) ? title : Title.Clean,
                Make = doc.Make,
                Model = doc.Model,
                Year = doc.Year,
                Price = doc.Price,
                Mileage = doc.Mileage,
                Transmission = Enum.TryParse<Transmission>(doc.Transmission, true, out var transmission) ? transmission : Transmission.Automatic,
                FuelType = Enum.TryParse<FuelType>(doc.FuelType, true, out var fuelType) ? fuelType : FuelType.Gasoline,
                Engine = doc.Engine ?? "",
                Drive = Enum.TryParse<Drive>(doc.Drive, true, out var drive) ? drive : Drive.FWD,
                VIN = doc.VIN ?? "",
                Exterior = doc.Exterior ?? "",
                Interior = doc.Interior ?? "",
                Doors = doc.Doors,
                Seats = doc.Seats,
                MpgCity = doc.MpgCity,
                MpgHighway = doc.MpgHighway,
                MpgCombined = doc.MpgCombined,
                Horsepower = doc.Horsepower,
                Torque = doc.Torque,
                Cylinders = doc.Cylinders,
                StockNumber = doc.StockNumber,
                Description = doc.Description ?? "",
                Comments = doc.Comments ?? "",
                Features = doc.Features ?? [],
                IsArchived = doc.IsArchived,
                SoldPrice = doc.SoldPrice,
                SoldTo = doc.SoldTo,
                SoldDate = doc.SoldDate,
                SoldComments = doc.SoldComments,
                ViewCount = doc.ViewCount,
                SaveCount = doc.SaveCount
            };
            foreach (var url in doc.ImageUrls ?? [])
                vehicle.ImageUrls?.Add(url);
            foreach (var record in doc.MaintenanceRecords ?? [])
                vehicle.MaintenanceRecords?.Add(record.ToDomain());
            return vehicle;
        }

        //private static Drive ParseDrive(string? value)
        //{
        //    if (string.IsNullOrWhiteSpace(value)) return default;
        //    var normalized = value!.Trim().ToUpperInvariant();
        //    if (normalized == "4WD") return Drive._4WD;
        //    return Enum.Parse<Drive>(normalized, true);
        //}

        public static VehicleDocument ToDocument(this Vehicle domain)
            => new()
            {
                Id = domain.Id,
                Title = domain.Title.ToString(),
                Make = domain.Make,
                Model = domain.Model,
                Year = domain.Year,
                Price = domain.Price,
                Mileage = domain.Mileage,
                Transmission = domain.Transmission.ToString(),
                FuelType = domain.FuelType.ToString(),
                Engine = domain.Engine ?? "",
                Drive = domain.Drive.ToString()?.TrimStart('_'),
                VIN = domain.VIN ?? "",
                Exterior = domain.Exterior ?? "",
                Interior = domain.Interior ?? "",
                Doors = domain.Doors,
                Seats = domain.Seats,
                MpgCity = domain.MpgCity,
                MpgHighway = domain.MpgHighway,
                MpgCombined = domain.MpgCombined,
                Horsepower = domain.Horsepower,
                Torque = domain.Torque,
                Cylinders = domain.Cylinders,
                StockNumber = domain.StockNumber,
                Description = domain.Description ?? "",
                Comments = domain.Comments ?? "",
                Features = domain.Features ?? [],
                ImageUrls = domain.ImageUrls ?? [],
                MaintenanceRecords = domain.MaintenanceRecords?.Select(x => x.ToDocument()).ToList() ?? [],
                UpdatedUtc = DateTime.UtcNow,
                IsArchived = domain.IsArchived,
                SoldPrice = domain.SoldPrice,
                SoldTo = domain.SoldTo,
                SoldDate = domain.SoldDate,
                SoldComments = domain.SoldComments,
                ViewCount = domain.ViewCount,
                SaveCount = domain.SaveCount
            };
    }
}
