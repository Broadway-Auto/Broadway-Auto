namespace VehicleInventory.Infrastructure.Repositories;

public interface IVehicleSaveRepository
{
    /// <returns>True if this visitor was newly registered for the vehicle (increment SaveCount).</returns>
    Task<bool> TryRegisterSaveAsync(Guid vehicleId, string visitorId, string environment, CancellationToken cancellationToken = default);

    /// <returns>True if a row was removed (decrement SaveCount).</returns>
    Task<bool> TryUnregisterSaveAsync(Guid vehicleId, string visitorId, string environment, CancellationToken cancellationToken = default);
}
