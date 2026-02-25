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
            Engine = vehicle.Engine,
            Drive = vehicle.Drive.ToString().TrimStart('_'),
            VIN = vehicle.VIN,
            Exterior = vehicle.Exterior,
            Interior = vehicle.Interior,
            Doors = vehicle.Doors,
            Seats = vehicle.Seats,
            MpgCity = vehicle.mpgCity,
            MpgHighway = vehicle.mpgHighway,
            MpgCombined = vehicle.MpgCombined,
            Horsepower = vehicle.Horsepower,
            Torque = vehicle.Torque,
            Cylinders = vehicle.Cylinders,
            StockNumber = vehicle.StockNumber,
            Description = vehicle.Description,
            Comments = vehicle.Comments,
            Features = vehicle.Features ?? [],
            ImageUrls = [.. vehicle.ImageUrls],
            MaintenanceRecords = [.. vehicle.MaintenanceRecords.Select(m => m.ToDocument())]
        };


        // =========================
        // Mongo Document -> Domain
        // =========================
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
                Enum.Parse<FuelType>(doc.FuelType, true)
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
            foreach (var url in doc.ImageUrls ?? [])
                vehicle.ImageUrls.Add(url);
            foreach (var record in doc.MaintenanceRecords ?? new List<MaintenanceRecordDocument>())
                vehicle.MaintenanceRecords.Add(record.ToDomain());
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
            Engine = vehicle.Engine,
            Drive = vehicle.Drive.ToString().TrimStart('_'),
            VIN = vehicle.VIN,
            Exterior = vehicle.Exterior,
            Interior = vehicle.Interior,
            Doors = vehicle.Doors,
            Seats = vehicle.Seats,
            MpgCity = vehicle.mpgCity,
            MpgHighway = vehicle.mpgHighway,
            MpgCombined = vehicle.MpgCombined,
            Horsepower = vehicle.Horsepower,
            Torque = vehicle.Torque,
            Cylinders = vehicle.Cylinders,
            StockNumber = vehicle.StockNumber,
            Description = vehicle.Description,
            Comments = vehicle.Comments,
            Features = vehicle.Features ?? [],
            ImageUrls = [.. vehicle.ImageUrls],
            MaintenanceRecords = vehicle.MaintenanceRecords
                .Select(m => m.ToDto())
                .ToList()
        };


        // =========================
        // Create Request -> Domain
        // =========================
        public static Vehicle ToDomain(this CreateVehicleRequest request)
        {
            var vehicle = new Vehicle(
                Guid.NewGuid(),
                request.Make,
                request.Model,
                request.Year,
                request.Price,
                request.Mileage,
                request.ToTransmission(),
                request.ToFuelType()
            );

            vehicle.Engine = request.Engine;
            vehicle.Drive = request.ToDrive();
            vehicle.VIN = request.VIN;
            vehicle.Exterior = request.Exterior;
            vehicle.Interior = request.Interior;
            vehicle.Doors = request.Doors;
            vehicle.Seats = request.Seats;
            vehicle.mpgCity = request.MpgCity;
            vehicle.mpgHighway = request.MpgHighway;
            vehicle.MpgCombined = request.MpgCombined;
            vehicle.Horsepower = request.Horsepower;
            vehicle.Torque = request.Torque;
            vehicle.Cylinders = request.Cylinders;
            vehicle.StockNumber = request.StockNumber;
            vehicle.Description = request.Description;
            vehicle.Comments = request.Comments;
            vehicle.Features = request.Features ?? [];

            foreach (var url in request.ImageUrls ?? new List<string>())
                vehicle.ImageUrls.Add(url);

            foreach (var m in request.MaintenanceRecords ?? new List<CreateMaintenanceRequest>())
                vehicle.MaintenanceRecords.Add(m.ToDomain());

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
                vehicle.mpgCity = request.MpgCity.Value;
            if (request.MpgHighway.HasValue)
                vehicle.mpgHighway = request.MpgHighway.Value;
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
                vehicle.ImageUrls.Clear();
                foreach (var url in request.ImageUrls)
                    vehicle.ImageUrls.Add(url);
            }
            if (request.MaintenanceRecords != null)
            {
                vehicle.MaintenanceRecords.Clear();
                foreach (var m in request.MaintenanceRecords)
                    vehicle.MaintenanceRecords.Add(m.ToDomain());
            }
        }
    }
}