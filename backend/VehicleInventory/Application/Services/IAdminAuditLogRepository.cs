using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Application.Services;

public interface IAdminAuditLogRepository
{
    Task InsertAsync(AdminAuditLogDocument doc, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AdminAuditLogDocument>> ListRecentAsync(int take, CancellationToken cancellationToken = default);
}
