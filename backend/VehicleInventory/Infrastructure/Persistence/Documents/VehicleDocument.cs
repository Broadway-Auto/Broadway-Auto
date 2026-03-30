using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes; 

namespace VehicleInventory.Infrastructure.Persistence.Documents
{
    /// <summary>
    /// Mongo Schema for Vehicle documents. This class represents the structure of the data as it is stored in the MongoDB collection.
    /// </summary>
    /// <comments>
    ///     - Mongo-specific schema for how the vehicle data is stored in the database.
    ///     - Schema-controlled by the application, not the database. MongoDB is schema-less, but we define this class to ensure consistency in how we store and retrieve data.
    ///     - Safe to evolve over time as we can add new fields without breaking existing documents, but we should be mindful of how we handle changes to the schema (e.g., adding a new required field would require handling existing documents that do not have that field).
    /// </comments>
    public class VehicleDocument
    {
        [BsonId]
        [BsonRepresentation(BsonType.String)]
        public Guid Id { get; set; }
        public string? Title { get; set; } = "";
        public string? Make { get; set; } = default!;
        public string? Model { get; set; } = default!;
        public int? Year { get; set; }
        public decimal? Price { get; set; }
        public int? Mileage { get; set; }
        public string? Transmission { get; set; } = "";
        public string? FuelType { get; set; } = "";
        public string? Engine { get; set; } = "";
        public string? Drive { get; set; } = "";
        public string? VIN { get; set; } = "";
        public string? Exterior { get; set; } = "";
        public string? Interior { get; set; } = "";
        public int? Doors { get; set; }
        public int? Seats { get; set; }
        public int? MpgCity { get; set; }
        public int? MpgHighway { get; set; }
        public int? MpgCombined { get; set; }
        public int? Horsepower { get; set; }
        public int? Torque { get; set; }
        public int? Cylinders { get; set; }
        public int? StockNumber { get; set; }
        public string? Description { get; set; } = "";
        public string? Comments { get; set; } = "";
        public List<string>? Features { get; set; } = [];
        public List<string>? ImageUrls { get; set; } = [];
        public List<MaintenanceRecordDocument>? MaintenanceRecords { get; set; } = [];

        public int SchemaVersion { get; set; } = 1; // Add a schema version field to handle future changes in the document structure
        public DateTime CreatedUtc { get; set; } // Track when the document was created
        public DateTime UpdatedUtc { get; set; } // Track when the document was last updated

        public string Environment { get; set; } = "DEV"; // Optional field to track which environment the document was created in (e.g., "Development", "Production")
        public bool IsArchived { get; set; }
        public decimal? SoldPrice { get; set; }
        public string? SoldTo { get; set; }
        public DateTime? SoldDate { get; set; }
        public string? SoldComments { get; set; }

        /// <summary>Public detail views (admins do not increment).</summary>
        public int ViewCount { get; set; }

        /// <summary>Distinct visitors who saved this listing (see vehicleSaves collection).</summary>
        public int SaveCount { get; set; }
    }
}
