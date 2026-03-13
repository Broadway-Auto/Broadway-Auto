using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace VehicleInventory.Infrastructure.Persistence.Documents;

/// <summary>
/// A contact/inquiry submitted from the vehicle detail page "Contact me about this vehicle" form.
/// Stored so staff can follow up (and optionally forward to email later).
/// </summary>
public class VehicleInquiryDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = "";

    /// <summary>Vehicle listing ID the inquiry is about.</summary>
    public string VehicleId { get; set; } = "";

    /// <summary>Vehicle title at time of submission (e.g. "2020 Honda Accord").</summary>
    public string VehicleTitle { get; set; } = "";

    public string? Name { get; set; }
    /// <summary>Preferred contact: Phone, Email, Text message, Either.</summary>
    public string ContactMethod { get; set; } = "";
    public string? Phone { get; set; }
    public string? Email { get; set; }
    /// <summary>Best time: morning, afternoon, evening, asap, any.</summary>
    public string Timeframe { get; set; } = "";
    public string? Message { get; set; }

    public DateTime CreatedAtUtc { get; set; }
}
