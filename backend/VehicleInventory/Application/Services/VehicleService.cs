using Microsoft.Extensions.Hosting;
using VehicleInventory.Domain.Models;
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

    public class VehicleService(IVehicleRepository repo, IVehicleSaveRepository saves, IImageStorageService imageStorage, IHostEnvironment env) : IVehicleService
    {
        private readonly IVehicleRepository _repo = repo;
        private readonly IVehicleSaveRepository _saves = saves;
        private readonly IImageStorageService _imageStorage = imageStorage;
        private readonly IHostEnvironment _env = env;

        public Task<IReadOnlyList<Vehicle>> SearchAsync(VehicleSearchCriteria criteria)
            => _repo.SearchAsync(criteria);

        public Task<Vehicle?> GetByIdAsync(Guid id, bool recordView = false)
            => _repo.GetByIdAsync(id, recordView);

        public async Task<RecordVisitorSaveResult> RecordVisitorSaveAsync(Guid vehicleId, string visitorId, bool saved, CancellationToken cancellationToken = default)
        {
            if (!Guid.TryParse(visitorId, out _))
                return new RecordVisitorSaveResult(false, 0, "visitorId must be a UUID.");

            var existing = await _repo.GetByIdAsync(vehicleId);
            if (existing is null)
                return new RecordVisitorSaveResult(false, 0, "Vehicle not found.");

            var environment = _env.EnvironmentName;
            if (saved)
            {
                var added = await _saves.TryRegisterSaveAsync(vehicleId, visitorId, environment, cancellationToken);
                if (added) await _repo.AdjustSaveCountAsync(vehicleId, 1);
            }
            else
            {
                var removed = await _saves.TryUnregisterSaveAsync(vehicleId, visitorId, environment, cancellationToken);
                if (removed) await _repo.AdjustSaveCountAsync(vehicleId, -1);
            }

            var updated = await _repo.GetByIdAsync(vehicleId);
            return new RecordVisitorSaveResult(true, updated?.SaveCount ?? 0, null);
        }

        public async Task<Vehicle> CreateAsync(Vehicle vehicle)
        {
            await _repo.CreateAsync(vehicle);
            return vehicle;
        }
        public async Task<Vehicle?> UpdateAsync(Guid id, Vehicle updatedVehicle)
        {
            var existing = await _repo.GetByIdAsync(id);
            if (existing is null) return null;

            updatedVehicle.Id = id;

            // Delete any images that were removed from the vehicle's ImageUrls list
            if (existing.ImageUrls is not null)
            {
                // If the vehicle was just archived (sold), delete all of its images to save space.
                // Otherwise, only delete images that were removed from ImageUrls during this edit.
                var urlsToDelete = updatedVehicle.IsArchived
                    ? existing.ImageUrls
                    : existing.ImageUrls.Except(updatedVehicle.ImageUrls ?? [], StringComparer.OrdinalIgnoreCase);

                foreach (var url in urlsToDelete)
                {
                    await _imageStorage.DeleteAsync(url);
                }
            }
            
            // Clear the URLs on the archived record so the UI doesn't try to load broken links
            if (updatedVehicle.IsArchived) updatedVehicle.ImageUrls = [];

            await _repo.UpdateAsync(updatedVehicle);
            return updatedVehicle;
        }

        public Task<bool> DeleteAsync(Guid id)
            => _repo.DeleteAsync(id);
    }
}
