using Microsoft.Extensions.Options;
using MongoDB.Driver; 
using VehicleInventory.Infrastructure.Persistence.Documents;
using VehicleInventory.Infrastructure.Settings;

namespace VehicleInventory.Infrastructure.Persistence
{
    public class MongoDbContext
    {
        private readonly IMongoDatabase _database;

        public MongoDbContext(IOptions<MongoSettings> settings)
        {
            if (settings == null ||
                string.IsNullOrEmpty(settings.Value.ConnectionString) ||
                string.IsNullOrEmpty(settings.Value.DatabaseName))
            {
                throw new ArgumentException("MongoDB settings are not properly configured.");
            }

            var client = new MongoClient(settings.Value.ConnectionString);
            _database = client.GetDatabase(settings.Value.DatabaseName);
        }

        public IMongoCollection<TDocument> GetCollection<TDocument>(string name)
            => _database.GetCollection<TDocument>(name);

        // Optional strongly-typed accessor
        public IMongoCollection<VehicleDocument> Vehicles
            => GetCollection<VehicleDocument>("vehicles");
    }
}