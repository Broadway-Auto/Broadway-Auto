using VehicleInventory.Application.Services;
using VehicleInventory.Domain.Models;

namespace VehicleInventory.Infrastructure.Repositories
{
    public interface IVehicleRepository
    {
        Task<IReadOnlyList<Vehicle>> SearchAsync(VehicleSearchCriteria criteria);

        Task<Vehicle?> GetByIdAsync(Guid id, bool recordView = false);

        Task AdjustSaveCountAsync(Guid vehicleId, int delta);

        Task CreateAsync(Vehicle vehicle);

        Task UpdateAsync(Vehicle vehicle);

        Task<bool> DeleteAsync(Guid id);
        //Task DeleteImageAsync(string imageUrl);
   }
}
