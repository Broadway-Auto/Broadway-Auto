using MongoDB.Driver;
using VehicleInventory.API.Contracts.Mapping;
using VehicleInventory.Application.Services;
using VehicleInventory.Domain.Models;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories
{
    /// <summary>
    /// Mongo lives here now
    /// 
    /// 
    /// </summary>
    public class VehicleRepository : IVehicleRepository
    {
        private readonly IMongoCollection<VehicleDocument> _collection;
        private readonly IHostEnvironment _environment;

        public VehicleRepository(MongoDbContext context, IHostEnvironment environment)
        {
            _collection = context.GetCollection<VehicleDocument>("Vehicles");
            _environment = environment;
        }

        public async Task<IReadOnlyList<Vehicle>> SearchAsync(VehicleSearchCriteria criteria)
        {
            var filterBuilder = Builders<VehicleDocument>.Filter;
            var filter = filterBuilder.Empty;

            filter &= filterBuilder.Eq(x => x.Environment, _environment.EnvironmentName); // Ensure we only query documents for the current environment

            if (!string.IsNullOrWhiteSpace(criteria.Make))
                filter &= filterBuilder.Eq(x => x.Make, criteria.Make);

            if (!string.IsNullOrWhiteSpace(criteria.Model))
                filter &= filterBuilder.Eq(x => x.Model, criteria.Model);

            if (criteria.Year.HasValue)
                filter &= filterBuilder.Eq(x => x.Year, criteria.Year.Value);

            if (criteria.MinPrice.HasValue)
                filter &= filterBuilder.Gte(x => x.Price, criteria.MinPrice.Value);

            if (criteria.MaxPrice.HasValue)
                filter &= filterBuilder.Lte(x => x.Price, criteria.MaxPrice.Value);

            var docs = await _collection.Find(filter).ToListAsync();

            return [.. docs.Select(d => d.ToDomain())];
        }

        public async Task<Vehicle?> GetByIdAsync(Guid id)
        {
            var doc = await _collection.Find(x => x.Id == id && x.Environment == _environment.EnvironmentName).FirstOrDefaultAsync();
            return doc?.ToDomain();
        }

        public async Task CreateAsync(Vehicle vehicle)
        {
            var doc = vehicle.ToDocument();
            doc.Environment = _environment.EnvironmentName;  // ← THIS is “set during creation”
            doc.CreatedUtc = DateTime.UtcNow;  // ← THIS is “set during creation”
            doc.UpdatedUtc = DateTime.UtcNow;  // ← THIS is “set during creation”



            await _collection.InsertOneAsync(doc);
        }

        public async Task UpdateAsync(Vehicle vehicle)
        {
            var doc = vehicle.ToDocument();

            doc.Environment = _environment.EnvironmentName;
            doc.UpdatedUtc = DateTime.UtcNow;  // ← THIS is “set during update”
            
            await _collection.ReplaceOneAsync(x => x.Id == vehicle.Id && x.Environment == _environment.EnvironmentName, doc);
        }

        public async Task<bool> DeleteAsync(Guid id)
        {
            var result = await _collection.DeleteOneAsync(x => x.Id == id && x.Environment == _environment.EnvironmentName);
            return result.DeletedCount > 0;
        }
    }
}