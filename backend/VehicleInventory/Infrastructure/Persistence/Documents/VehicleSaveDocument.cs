using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace VehicleInventory.Infrastructure.Persistence.Documents;

/// <summary>One row per (environment, vehicle, anonymous visitor) who saved a listing.</summary>
public class VehicleSaveDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.String)]
    public Guid Id { get; set; }

    [BsonRepresentation(BsonType.String)]
    public Guid VehicleId { get; set; }

    public string VisitorId { get; set; } = "";

    public string Environment { get; set; } = "";

    public DateTime CreatedUtc { get; set; }
}
