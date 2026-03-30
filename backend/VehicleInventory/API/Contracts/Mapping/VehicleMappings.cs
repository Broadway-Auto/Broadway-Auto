using MongoDB.Bson;
using VehicleInventory.API.Contracts.Mapping;
using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.API.Contracts.Responses;
using VehicleInventory.Domain.Models;
using VehicleInventory.Domain.Models.Enums;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.API.Contracts.Mapping
{
    public static class VehicleMappings
    {
        // =========================
        // Domain -> Mongo Document
        // =========================
        public static VehicleDocument ToDocument(this Vehicle vehicle) => new()
        {
            Id = vehicle.Id,
            Make = vehicle.Make,
            Model = vehicle.Model,
            Year = vehicle.Year,
            Price = vehicle.Price,
            Mileage = vehicle.Mileage,
            Transmission = vehicle.Transmission.ToString(),
            FuelType = vehicle.FuelType.ToString(),
            Title = vehicle.Title?.ToString(),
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
            ImageUrls = [.. vehicle.ImageUrls ?? []],
            MaintenanceRecords = [.. (vehicle.MaintenanceRecords ?? []).Select(m => m.ToDocument())],
            IsArchived = vehicle.IsArchived,
            SoldPrice = vehicle.SoldPrice,
            SoldTo = vehicle.SoldTo,
            SoldDate = vehicle.SoldDate,
            SoldComments = vehicle.SoldComments,
            ViewCount = vehicle.ViewCount,
            SaveCount = vehicle.SaveCount
        };


        // =========================
        // Mongo Document -> Domain
        // =========================
        public static Vehicle ToDomain(this VehicleDocument doc)
        {
            var vehicle = new Vehicle
            {
                Id = doc.Id,
                Make = doc.Make,
                Model = doc.Model,
                Year = doc.Year,
                Price = doc.Price,
                Mileage = doc.Mileage,
                Transmission = doc.Transmission == null ? default : Enum.Parse<Transmission>(doc.Transmission, true),
                FuelType = doc.FuelType == null ? default : Enum.Parse<FuelType>(doc.FuelType, true),
                Title = string.IsNullOrWhiteSpace(doc.Title) ? default : Enum.Parse<Title>(doc.Title!.Trim(), true),
                Engine = doc.Engine,
                Drive = ParseDrive(doc.Drive!),
                VIN = doc.VIN,
                Exterior = doc.Exterior,
                Interior = doc.Interior,
                Doors = doc.Doors,
                Seats = doc.Seats,
                MpgCity = doc.MpgCity,
                MpgHighway = doc.MpgHighway,
                MpgCombined = doc.MpgCombined,
                Horsepower = doc.Horsepower,
                Torque = doc.Torque,
                Cylinders = doc.Cylinders,
                StockNumber = doc.StockNumber,
                Description = doc.Description,
                Comments = doc.Comments,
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
            foreach (var record in doc.MaintenanceRecords ?? new List<MaintenanceRecordDocument>())
                vehicle.MaintenanceRecords?.Add(record.ToDomain());
            return vehicle;
        }

        private static Drive ParseDrive(string value)
        {
            if (string.IsNullOrWhiteSpace(value)) return default;
            var normalized = value.Trim().ToUpperInvariant();
            if (normalized == "4WD") return Drive._4WD;
            return Enum.Parse<Drive>(normalized, true);
        }


        // =========================
        // Domain -> API DTO
        // =========================
        public static VehicleDto ToDto(this Vehicle vehicle) => new()
        {
            Id = vehicle.Id,
            Make = vehicle.Make,
            Model = vehicle.Model,
            Year = vehicle.Year,
            Price = vehicle.Price,
            Mileage = vehicle.Mileage,
            Transmission = vehicle.Transmission.ToString(),
            FuelType = vehicle.FuelType.ToString(),
            Title = vehicle.Title?.ToString(),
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
            ImageUrls = [.. vehicle.ImageUrls ?? []],
            MaintenanceRecords = [.. (vehicle.MaintenanceRecords ?? []).Select(m => m.ToDto())],
            IsArchived = vehicle.IsArchived,
            SoldPrice = vehicle.SoldPrice,
            SoldTo = vehicle.SoldTo,
            SoldDate = vehicle.SoldDate,
            SoldComments = vehicle.SoldComments,
            ViewCount = vehicle.ViewCount,
            SaveCount = vehicle.SaveCount
        };


        // =========================
        // Create Request -> Domain
        // =========================
        public static Vehicle ToDomain(this CreateVehicleRequest request)
        {
            var vehicle = new Vehicle
            {
                Id = Guid.NewGuid(),
                Make = request.Make,
                Model = request.Model,
                Year = request.Year,
                Price = request.Price,
                Mileage = request.Mileage,
                Transmission = request.ToTransmission(),
                FuelType = request.ToFuelType(),
                Title = request.ToTitle(),
                Engine = request.Engine,
                Drive = request.ToDrive(),
                VIN = request.VIN,
                Exterior = request.Exterior,
                Interior = request.Interior,
                Doors = request.Doors,
                Seats = request.Seats,
                MpgCity = request.MpgCity,
                MpgHighway = request.MpgHighway,
                MpgCombined = request.MpgCombined,
                Horsepower = request.Horsepower,
                Torque = request.Torque,
                Cylinders = request.Cylinders,
                StockNumber = request.StockNumber,
                Description = request.Description,
                Comments = request.Comments,
                Features = request.Features
            };

            foreach (var url in request.ImageUrls ?? new List<string>())
                vehicle.ImageUrls?.Add(url);

            foreach (var m in request.MaintenanceRecords ?? new List<CreateMaintenanceRequest>())
                vehicle.MaintenanceRecords?.Add(m.ToDomain());

            return vehicle;
        }

        public static void ApplyUpdates(this Vehicle vehicle, UpdateVehicleRequest request)
        {
            if (!string.IsNullOrWhiteSpace(request.Make))
                vehicle.Make = request.Make;
            if (!string.IsNullOrWhiteSpace(request.Model))
                vehicle.Model = request.Model;
            if (request.Year.HasValue)
                vehicle.Year = request.Year.Value;
            if (request.Price.HasValue)
                vehicle.Price = request.Price.Value;
            if (request.Mileage.HasValue)
                vehicle.Mileage = request.Mileage.Value;
            if (!string.IsNullOrWhiteSpace(request.Transmission))
                vehicle.Transmission = request.ToTransmission();
            if (!string.IsNullOrWhiteSpace(request.FuelType))
                vehicle.FuelType = request.ToFuelType();
            if (!string.IsNullOrWhiteSpace(request.Title))
                vehicle.Title = request.ToTitle();
            if (request.Engine != null)
                vehicle.Engine = request.Engine;
            if (!string.IsNullOrWhiteSpace(request.Drive))
                vehicle.Drive = request.ToDrive();
            if (request.VIN != null)
                vehicle.VIN = request.VIN;
            if (request.Exterior != null)
                vehicle.Exterior = request.Exterior;
            if (request.Interior != null)
                vehicle.Interior = request.Interior;
            if (request.Doors.HasValue)
                vehicle.Doors = request.Doors.Value;
            if (request.Seats.HasValue)
                vehicle.Seats = request.Seats.Value;
            if (request.MpgCity.HasValue)
                vehicle.MpgCity = request.MpgCity.Value;
            if (request.MpgHighway.HasValue)
                vehicle.MpgHighway = request.MpgHighway.Value;
            if (request.MpgCombined.HasValue)
                vehicle.MpgCombined = request.MpgCombined.Value;
            if (request.Horsepower.HasValue)
                vehicle.Horsepower = request.Horsepower.Value;
            if (request.Torque.HasValue)
                vehicle.Torque = request.Torque.Value;
            if (request.Cylinders.HasValue)
                vehicle.Cylinders = request.Cylinders.Value;
            if (request.StockNumber.HasValue)
                vehicle.StockNumber = request.StockNumber.Value;
            if (request.Description != null)
                vehicle.Description = request.Description;
            if (request.Comments != null)
                vehicle.Comments = request.Comments;
            if (request.Features != null)
            {
                vehicle.Features ??= [];
                vehicle.Features.Clear();
                vehicle.Features.AddRange(request.Features);
            }
            if (request.ImageUrls != null)
            {
                vehicle.ImageUrls?.Clear();
                foreach (var url in request.ImageUrls)
                    vehicle.ImageUrls?.Add(url);
            }
            if (request.MaintenanceRecords != null)
            {
                vehicle.MaintenanceRecords?.Clear();
                foreach (var m in request.MaintenanceRecords)
                    vehicle.MaintenanceRecords?.Add(m.ToDomain());
            }
            if (request.IsArchived.HasValue)
            {
                if (request.IsArchived.Value)
                {
                    vehicle.IsArchived = true;
                    if (request.SoldPrice.HasValue)
                        vehicle.SoldPrice = request.SoldPrice.Value;
                    if (request.SoldTo != null)
                        vehicle.SoldTo = request.SoldTo.Trim();
                    if (request.SoldDate.HasValue)
                        vehicle.SoldDate = request.SoldDate.Value;
                    if (request.SoldComments != null)
                        vehicle.SoldComments = request.SoldComments.Trim();
                }
                else
                {
                    vehicle.IsArchived = false;
                    vehicle.SoldPrice = null;
                    vehicle.SoldTo = null;
                    vehicle.SoldDate = null;
                    vehicle.SoldComments = null;
                }
            }
        }
    }
}