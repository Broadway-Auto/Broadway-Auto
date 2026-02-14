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
            ImageUrls = [.. vehicle.ImageUrls],
            MaintenanceRecords = [.. vehicle.MaintenanceRecords.Select(m => m.ToDocument())]
        };


        // =========================
        // Mongo Document -> Domain
        // =========================
        public static Vehicle ToDomain(this VehicleDocument doc) => new Vehicle(
            doc.Id,
            doc.Make,
            doc.Model,
            doc.Year,
            doc.Price,
            doc.Mileage,
            Enum.Parse<Transmission>(doc.Transmission, true),
            Enum.Parse<FuelType>(doc.FuelType, true)
        )
        // Add images and maintenance manually since domain has readonly collections
        .Also(vehicle =>
        {
            foreach (var url in doc.ImageUrls)
                vehicle.ImageUrls.Add(url);

            foreach (var record in doc.MaintenanceRecords ?? new List<MaintenanceRecordDocument>())
                vehicle.MaintenanceRecords.Add(record.ToDomain());
        });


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

            foreach (var url in request.ImageUrls ?? new List<string>())
                vehicle.ImageUrls.Add(url);

            foreach (var m in request.MaintenanceRecords ?? new List<CreateMaintenanceRequest>())
                vehicle.MaintenanceRecords.Add(m.ToDomain());

            return vehicle;
        }

        // =========================
        // Helper for inline side-effects
        // =========================
        private static T Also<T>(this T obj, Action<T> action)
        {
            action(obj);
            return obj;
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