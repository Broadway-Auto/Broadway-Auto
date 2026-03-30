namespace VehicleInventory.Application.Services;

/// <summary>Records admin actions for the audit log (best-effort; failures are swallowed).</summary>
public interface IAdminAuditService
{
    void Log(string actorUsername, string action, string? entityType = null, string? entityId = null, string? summary = null);
}
