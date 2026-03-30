using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Application.Services;

public interface IAdminUserRepository
{
    Task<AdminUserDocument?> FindByUsernameAsync(string username, CancellationToken cancellationToken = default);
    Task<AdminUserDocument?> FindByIdAsync(string id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AdminUserDocument>> ListAllAsync(CancellationToken cancellationToken = default);
    Task<AdminUserDocument> CreateAsync(string username, string passwordHash, string role, CancellationToken cancellationToken = default);
    Task<long> CountAsync(CancellationToken cancellationToken = default);
    Task<long> CountOwnersAsync(CancellationToken cancellationToken = default);
    Task<bool> DeleteByIdAsync(string id, CancellationToken cancellationToken = default);
    Task<bool> UpdatePasswordHashAsync(string id, string passwordHash, CancellationToken cancellationToken = default);
    Task<bool> UpdateRoleAsync(string id, string role, CancellationToken cancellationToken = default);
    Task TouchLastSeenByUsernameAsync(string username, CancellationToken cancellationToken = default);
}
