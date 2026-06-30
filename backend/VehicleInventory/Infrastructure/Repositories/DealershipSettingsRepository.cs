using MongoDB.Driver;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories;

public class DealershipSettingsRepository : IDealershipSettingsRepository
{
    private readonly IMongoCollection<DealershipSettingsDocument> _collection;
    private readonly IHostEnvironment _environment;

    public DealershipSettingsRepository(MongoDbContext context, IHostEnvironment environment)
    {
        _collection = context.GetCollection<DealershipSettingsDocument>("siteSettings");
        _environment = environment;
    }

    public async Task<DealershipSettingsDocument?> GetAsync(string environmentName, CancellationToken cancellationToken = default)
    {
        return await _collection
            .Find(x => x.Id == "dealership" && x.Environment == environmentName)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task UpsertAsync(DealershipSettingsDocument document, CancellationToken cancellationToken = default)
    {
        document.Id = "dealership";
        document.Environment = _environment.EnvironmentName;
        document.UpdatedUtc = DateTime.UtcNow;
        await _collection.ReplaceOneAsync(
            x => x.Id == document.Id && x.Environment == document.Environment,
            document,
            new ReplaceOptions { IsUpsert = true },
            cancellationToken);
    }
}
