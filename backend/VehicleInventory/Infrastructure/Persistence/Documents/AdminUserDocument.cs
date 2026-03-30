using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace VehicleInventory.Infrastructure.Persistence.Documents;

/// <summary>
/// Admin user stored in MongoDB. Admins can log in from anywhere with username and password.
/// </summary>
public class AdminUserDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = "";

    /// <summary>Unique login name (case-insensitive match).</summary>
    public string Username { get; set; } = "";

    /// <summary>BCrypt hash of the password. Never store plain passwords.</summary>
    public string PasswordHash { get; set; } = "";

    public DateTime CreatedAtUtc { get; set; }

    /// <summary>Owner = full admin management; Admin = standard access.</summary>
    public string Role { get; set; } = "Admin";

    /// <summary>Updated when the admin makes an authenticated API request (throttled).</summary>
    public DateTime? LastSeenAtUtc { get; set; }
}
