namespace VehicleInventory.API.Contracts.Responses
{
    /// <summary>
    /// Represents a data transfer object containing information about a vehicle, including identification,
    /// specifications, and pricing details.
    /// </summary>
    /// <comments>
    ///     - Represents the shape of the data we send back to the outside world when we return information about a vehicle listing.
    ///     - Stable shape for the frontend. --- EGRESS CONTRACT
    ///     - Often hides internal fields that are not relevant to the client or that we do not want to expose (e.g., database-specific fields, internal IDs, etc.).
    ///     
    ///     - DTOs are often used to decouple the internal domain model from the external representation of data, allowing for flexibility in how data is presented and consumed by clients.
    ///     - Additionally, DTOs are boundaries between trust zones. 
    ///     - They are not trusted blindly and should be validated and sanitized before being used in the application, especially when they are used as input (e.g., CreateVehicleRequest). 
    ///     - However, when used as output (e.g., VehicleDto), they are typically constructed from trusted internal data and can be considered safe to send to clients.
    ///     
    ///     - DTOs:
    ///         - Strings, prmitives, lists, other DTOs (no complex domain logic or behavior)
    ///         - No enums - use strings instead to avoid coupling the client to our internal enum representations. This also allows for more flexibility in how we represent these values to the client (e.g., we can change the internal enum values without affecting the client).
    ///         - No domain leakage - we should not expose internal domain models or database-specific fields in our DTOs. The DTO should be a simplified representation of the data that is relevant to the client, without exposing internal implementation details.
    /// </comments>
    public record VehicleDto
    {
        public Guid Id { get; init; }
        public string? Make { get; init; } = default!;
        public string? Model { get; init; } = default!;
        public int? Year { get; init; }
        public decimal? Price { get; init; }
        public int? Mileage { get; init; }
        public string? Transmission { get; init; } = default!;
        public string? FuelType { get; init; } = default!;
        public string? Title { get; init; } = default!;
        public string? Engine { get; init; } = default!;
        public string? Drive { get; init; } = default!;
        public string? VIN { get; init; } = default!;
        public string? Exterior { get; init; } = default!;
        public string? Interior { get; init; } = default!;
        public int? Doors { get; init; }
        public int? Seats { get; init; }
        public int? MpgCity { get; init; }
        public int? MpgHighway { get; init; }
        public int? MpgCombined { get; init; }
        public int? Horsepower { get; init; }
        public int? Torque { get; init; }
        public int? Cylinders { get; init; }
        public int? StockNumber { get; init; }
        public string? Description { get; init; } = default!;
        public string? Comments { get; init; } = default!;
        public IReadOnlyList<string>? Features { get; init; } = [];
        public IReadOnlyList<string>? ImageUrls { get; init; } = [];
        public IReadOnlyList<MaintenanceRecordDto>? MaintenanceRecords { get; init; } = [];
        public bool IsArchived { get; init; }
        public decimal? SoldPrice { get; init; }
        public string? SoldTo { get; init; }
        public DateTime? SoldDate { get; init; }
        public string? SoldComments { get; init; }

        public int ViewCount { get; init; }

        public int SaveCount { get; init; }
    }
}