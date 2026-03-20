using MongoDB.Bson.Serialization.Attributes;

namespace VehicleInventory.Infrastructure.Persistence.Documents;

/// <summary>Public “About us” copy scoped by deployment environment.</summary>
public class AboutSiteDocument
{
    [BsonId]
    public string Id { get; set; } = "about";

    public string Environment { get; set; } = "";

    public string Tagline { get; set; } = "";

    public List<string> IntroParagraphs { get; set; } = [];

    public string GoogleLinkLead { get; set; } = "Find us on Google";

    public string GoogleLinkTail { get; set; } = " for directions, hours, and more.";

    public DateTime UpdatedUtc { get; set; }
}
