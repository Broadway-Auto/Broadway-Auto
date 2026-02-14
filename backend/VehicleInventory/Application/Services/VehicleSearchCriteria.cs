using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.Application.Services
{
    /// <summary>
    /// Represents a set of criteria used to filter vehicles in a search operation.
    /// </summary>
    /// <remarks>
    /// Use this class to specify one or more search parameters, such as make, model, year, price
    /// range, mileage range, transmission type, or fuel type, when querying for vehicles. All properties are optional;
    /// only the specified criteria will be applied to the search.
    /// </remarks>
    public class VehicleSearchCriteria
    {
        public string? Make { get; init; }
        public string? Model { get; init; }
        public int? Year { get; init; }
        public decimal? MinPrice { get; init; }
        public decimal? MaxPrice { get; init; }
        public int? MinMileage { get; init; }
        public int? MaxMileage { get; init; }
        public Transmission? Transmission { get; init; }
        public FuelType? FuelType { get; init; }

    }
}
