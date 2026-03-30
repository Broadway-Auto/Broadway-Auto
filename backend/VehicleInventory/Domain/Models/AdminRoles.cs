namespace VehicleInventory.Domain.Models;

public static class AdminRoles
{
    public const string Owner = "Owner";
    public const string Admin = "Admin";

    public static bool IsOwner(string? role) =>
        string.Equals(role, Owner, StringComparison.OrdinalIgnoreCase);

    public static string NormalizeOrDefault(string? role) =>
        IsOwner(role) ? Owner : Admin;
}
