using VehicleInventory.API.Contracts.Mapping;
using VehicleInventory.Domain.Models;
using VehicleInventory.Domain.Models.Enums;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Persistence.Mappings
{

    public static class VehicleDocumentMappings
    {
        public static Vehicle ToDomain(this VehicleDocument doc)
            => new Vehicle(
                doc.Id,
                doc.Make,
                doc.Model,
                doc.Year,
                doc.Price,
                doc.Mileage,
                Enum.Parse<Transmission>(doc.Transmission),
                Enum.Parse<FuelType>(doc.FuelType),
                doc.ImageUrls,
                doc.MaintenanceRecords.Select(x => x.ToDomain()).ToList()
            );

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
                ImageUrls = domain.ImageUrls ?? [],
                MaintenanceRecords = domain.MaintenanceRecords?
                    .Select(x => x.ToDocument()).ToList() ?? [],
                UpdatedUtc = DateTime.UtcNow
            };
    }
}
