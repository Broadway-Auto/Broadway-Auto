using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Services;

public class AdminAuditService : IAdminAuditService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<AdminAuditService> _logger;

    public AdminAuditService(IServiceScopeFactory scopeFactory, ILogger<AdminAuditService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    public void Log(string actorUsername, string action, string? entityType = null, string? entityId = null, string? summary = null)
    {
        if (string.IsNullOrWhiteSpace(actorUsername)) return;
        _ = Task.Run(async () =>
        {
            try
            {
                await using var scope = _scopeFactory.CreateAsyncScope();
                var repo = scope.ServiceProvider.GetRequiredService<IAdminAuditLogRepository>();
                await repo.InsertAsync(new AdminAuditLogDocument
                {
                    AtUtc = DateTime.UtcNow,
                    ActorUsername = actorUsername.Trim(),
                    Action = action,
                    EntityType = entityType,
                    EntityId = entityId,
                    Summary = summary
                });
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Audit log insert failed for {Action}", action);
            }
        });
    }
}
