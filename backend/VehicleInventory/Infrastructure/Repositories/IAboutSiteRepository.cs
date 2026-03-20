using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories;

public interface IAboutSiteRepository
{
    Task<AboutSiteDocument?> GetAsync(string environmentName, CancellationToken cancellationToken = default);
    Task UpsertAsync(AboutSiteDocument document, CancellationToken cancellationToken = default);
}
