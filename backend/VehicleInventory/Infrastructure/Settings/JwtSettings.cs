namespace VehicleInventory.Infrastructure.Settings;

public class JwtSettings
{
    public const string SectionName = "Jwt";

    public string SecretKey { get; set; } = "";
    public string Issuer { get; set; } = "BroadwayAuto";
    public string Audience { get; set; } = "BroadwayAuto";
    /// <summary>Token lifetime in minutes. Default 60.</summary>
    public int ExpirationMinutes { get; set; } = 60;
}
