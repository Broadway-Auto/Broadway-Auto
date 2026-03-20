using MongoDB.Driver;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories;

public class AboutSiteRepository : IAboutSiteRepository
{
    private readonly IMongoCollection<AboutSiteDocument> _collection;
    private readonly IHostEnvironment _environment;

    public AboutSiteRepository(MongoDbContext context, IHostEnvironment environment)
    {
        _collection = context.GetCollection<AboutSiteDocument>("siteAbout");
        _environment = environment;
    }

    public async Task<AboutSiteDocument?> GetAsync(string environmentName, CancellationToken cancellationToken = default)
    {
        return await _collection
            .Find(x => x.Id == "about" && x.Environment == environmentName)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task UpsertAsync(AboutSiteDocument document, CancellationToken cancellationToken = default)
    {
        document.Id = "about";
        document.Environment = _environment.EnvironmentName;
        document.UpdatedUtc = DateTime.UtcNow;
        await _collection.ReplaceOneAsync(
            x => x.Id == document.Id && x.Environment == document.Environment,
            document,
            new ReplaceOptions { IsUpsert = true },
            cancellationToken);
    }
}
