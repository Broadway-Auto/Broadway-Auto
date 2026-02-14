using VehicleInventory.Domain.Models;
using VehicleInventory.Domain.Models.Enums; 

namespace VehicleInventory.Application.Services
{
    public interface IVehicleService
    {
        //Task<IEnumerable<Vehicle>> GetAsync(
        //    string? make = null,
        //    string? model = null,
        //    int? year = null,
        //    decimal? minPrice = null,
        //    decimal? maxPrice = null,
        //    int? minMileage = null,
        //    int? maxMileage = null,
        //    Transmission? transmission = null,
        //    FuelType? fuelType = null
        //);

        Task<IReadOnlyList<Vehicle>> SearchAsync(VehicleSearchCriteria searchCriteria);

        Task<Vehicle?> GetByIdAsync(Guid id);
        Task<Vehicle> CreateAsync(Vehicle vehicle);
        Task<Vehicle> CreateAsync(string make, string model, int year, decimal price, int mileage, Transmission transmission, FuelType fuelType, List<string> imageUrls, List<MaintenanceRecord> maintenanceRecords);
        
        Task<Vehicle?> UpdateAsync(Guid id, Vehicle updatedVehicle);
    
        //Task<Vehicle> CreateAsync(string make, string model, int year, decimal price, int mileage, Transmission transmission, FuelType fuelType, List<string>? imageUrls = null);

        Task<bool> DeleteAsync(Guid id);
    }
}
