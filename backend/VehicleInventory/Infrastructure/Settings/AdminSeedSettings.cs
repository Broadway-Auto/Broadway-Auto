namespace VehicleInventory.Infrastructure.Settings;

/// <summary>
/// Used only for the one-time "seed first admin" endpoint. Set AdminSeed:SecretKey in User Secrets;
/// anyone who knows this key can create the first admin when the adminUsers collection is empty.
/// </summary>
public class AdminSeedSettings
{
    public const string SectionName = "AdminSeed";

    public string SecretKey { get; set; } = "";
}
