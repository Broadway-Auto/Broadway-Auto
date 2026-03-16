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
        public Title? Title { get; init; }
        public string? Engine { get; init; }
        public Drive? Drive { get; init; }
        public string? VIN { get; init; }
        public string? Exterior { get; init; }
        public string? Interior { get; init; }
        public int? Doors { get; init; }
        public int? Seats { get; init; }
        public int? MpgCity { get; init; }
        public int? MpgHighway { get; init; }
        public int? MpgCombined { get; init; }
        public int? Horsepower { get; init; }
        public int? Torque { get; init; }
        public int? Cylinders { get; init; }
        public int? StockNumber { get; init; }
        public string? Description { get; init; }
        public string? Comments { get; init; }
        /// <summary>When true, include archived (sold) vehicles in search results. Default false excludes them.</summary>
        public bool IncludeArchived { get; init; }
    }
}
