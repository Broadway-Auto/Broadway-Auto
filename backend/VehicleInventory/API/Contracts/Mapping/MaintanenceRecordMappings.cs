using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.API.Contracts.Responses;
using VehicleInventory.Domain.Models;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.API.Contracts.Mapping
{
    public static class MaintanenceRecordMappings
    {

        // Add this method to map MaintenanceRecord to MaintenanceRecordDocument
        public static MaintenanceRecordDocument ToDocument(this MaintenanceRecord record)
        {
            return new MaintenanceRecordDocument
            {
                // Map properties from MaintenanceRecord to MaintenanceRecordDocument here
                // Example (uncomment and adjust as needed based on actual properties):

                Date = record.Date,
                Description = record.Description,
                Mileage = record.Mileage
            };
        }

        // =========================
        // Maintenance Mappings
        // ========================= 

        public static MaintenanceRecord ToDomain(this MaintenanceRecordDocument doc) => new()
        {
            Date = doc.Date,
            Description = doc.Description,
            Mileage = doc.Mileage
        };

        public static MaintenanceRecordDto ToDto(this MaintenanceRecord record) => new()
        {
            Date = record.Date,
            Description = record.Description,
            Mileage = record.Mileage
        };

        public static MaintenanceRecord ToDomain(this CreateMaintenanceRequest request) => new()
        {
            Date = request.Date,
            Description = request.Description,
            Mileage = request.Mileage
        };

        // =========================
        // Maintenance Update Mappings
        // =========================
        public static MaintenanceRecord ToDomain(this UpdateMaintenanceRequest request) => new()
        {
            Date = request.Date,
            Description = request.Description,
            Mileage = request.Mileage
        };



    }
}
