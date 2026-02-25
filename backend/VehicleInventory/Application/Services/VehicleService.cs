using VehicleInventory.Domain.Models;
using VehicleInventory.Domain.Models.Enums;
using VehicleInventory.Infrastructure.Repositories; 

namespace VehicleInventory.Application.Services
{

    /// <summary>
    /// Provides operations for managing vehicles, including creation, retrieval, updating, and deletion. Implements the
    /// IVehicleService interface to interact with vehicle data stored in a MongoDB database.
    /// </summary>
    /// <remarks>
    /// VehicleService supports filtering and searching vehicles by various criteria such as make,
    /// model, year, price, mileage, transmission, and fuel type. All operations are performed asynchronously and are
    /// logged for traceability. This service is intended for use in applications that require persistent vehicle
    /// management and querying capabilities. Thread safety is ensured for database operations through the use of
    /// MongoDB's driver. For advanced scenarios, refer to the IVehicleService interface for additional contract
    /// details.
    /// </remarks>
    /// <comments>
    ///     What the SERVICE LAYER should do:
    ///         - Orchestrate business logic and data access for vehicle management operations.
    ///         - Talk to Persistence (e.g., MongoDB) and other external services as needed.
    ///         - Return DOMAIN MODELS, NOT DTOs. The service layer should return the core domain models (e.g., Vehicle) that represent the business entities in our application. It should not return DTOs, as those are meant for the API layer to shape the data for the client.
    ///         - Be easy to test.
    ///         
    ///     What the SERVICE LAYER should NOT do:
    ///         - Build Mongo filters inline everywhere. We can have helper methods or classes to build filters, but we should avoid having complex filter-building logic scattered throughout the service layer. This helps keep the service layer focused on business logic and makes it easier to maintain and test.
    ///         - Accept half a dozen overloads for creation.
    ///         - Leak Mongo details into its interface.
    ///         - Do async gymnastics (continueWith, etc.) everywhere. We can use async/await for better readability and maintainability, rather than using Task continuations everywhere. This helps keep the code cleaner and easier to understand.
    /// 
    /// </comments>

    public class VehicleService : IVehicleService
    {
        private readonly IVehicleRepository _repo;

        public VehicleService(IVehicleRepository repo)
        {
            _repo = repo;
        }

        public Task<IReadOnlyList<Vehicle>> SearchAsync(VehicleSearchCriteria criteria)
            => _repo.SearchAsync(criteria);

        public Task<Vehicle?> GetByIdAsync(Guid id)
            => _repo.GetByIdAsync(id);

        public async Task<Vehicle> CreateAsync(Vehicle vehicle)
        {
            await _repo.CreateAsync(vehicle);
            return vehicle;
        }


        public async Task<Vehicle> CreateAsync(string make, string model, int year, decimal price, int mileage, Transmission transmission, FuelType fuelType, List<string>? imageUrls = null, List<MaintenanceRecord>? maintenanceRecords = null)
        {
            var vehicle = new Vehicle
            {
                Make = make,
                Model = model,
                Year = year,
                Price = price,
                Mileage = mileage,
                Transmission = transmission,
                FuelType = fuelType,
                ImageUrls = imageUrls ?? ["missing_image.png"],
                MaintenanceRecords = maintenanceRecords ?? []
            };
            await _repo.CreateAsync(vehicle);
            return vehicle;
        }
        public async Task<Vehicle?> UpdateAsync(Guid id, Vehicle updatedVehicle)
        {
            var existing = await _repo.GetByIdAsync(id);
            if (existing is null) return null;

            updatedVehicle.Id = id;

            await _repo.UpdateAsync(updatedVehicle);
            return updatedVehicle;
        }

        public Task<bool> DeleteAsync(Guid id)
            => _repo.DeleteAsync(id);
    }
}
