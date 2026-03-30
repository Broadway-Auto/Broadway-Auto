using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace VehicleInventory.Infrastructure.Persistence.Documents;

public class AdminAuditLogDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = "";

    public DateTime AtUtc { get; set; }

    public string ActorUsername { get; set; } = "";

    /// <summary>e.g. VehicleCreated, VehicleUpdated, AdminUserDeleted</summary>
    public string Action { get; set; } = "";

    public string? EntityType { get; set; }

    public string? EntityId { get; set; }

    public string? Summary { get; set; }
}
