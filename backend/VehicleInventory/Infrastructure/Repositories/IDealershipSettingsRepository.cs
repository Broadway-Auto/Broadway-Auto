using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories;

public interface IDealershipSettingsRepository
{
    Task<DealershipSettingsDocument?> GetAsync(string environmentName, CancellationToken cancellationToken = default);
    Task UpsertAsync(DealershipSettingsDocument document, CancellationToken cancellationToken = default);
}
