using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Application.Services;

public interface IAdminUserRepository
{
    Task<AdminUserDocument?> FindByUsernameAsync(string username, CancellationToken cancellationToken = default);
    Task<AdminUserDocument> CreateAsync(string username, string passwordHash, CancellationToken cancellationToken = default);
    Task<long> CountAsync(CancellationToken cancellationToken = default);
}
