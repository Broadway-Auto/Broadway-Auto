using MongoDB.Bson.Serialization.Attributes;

namespace VehicleInventory.Infrastructure.Persistence.Documents;

/// <summary>Dealership-wide settings scoped by deployment environment.</summary>
public class DealershipSettingsDocument
{
    [BsonId]
    public string Id { get; set; } = "dealership";

    public string Environment { get; set; } = "";

    /// <summary>Documentation fee shown on all vehicle listings (FTC disclosure).</summary>
    public decimal DocumentationFee { get; set; }

    public DateTime UpdatedUtc { get; set; }
}
