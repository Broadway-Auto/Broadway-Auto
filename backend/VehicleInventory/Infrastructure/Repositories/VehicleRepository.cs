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

        public VehicleRepository(MongoDbContext context)
        {
            _collection = context.GetCollection<VehicleDocument>("Vehicles");
        }

        public async Task<IReadOnlyList<Vehicle>> SearchAsync(VehicleSearchCriteria criteria)
        {
            var filterBuilder = Builders<VehicleDocument>.Filter;
            var filter = filterBuilder.Empty;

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

            return docs.Select(d => d.ToDomain()).ToList();
        }

        public async Task<Vehicle?> GetByIdAsync(Guid id)
        {
            var doc = await _collection.Find(x => x.Id == id).FirstOrDefaultAsync();
            return doc?.ToDomain();
        }

        public async Task CreateAsync(Vehicle vehicle)
        {
            await _collection.InsertOneAsync(vehicle.ToDocument());
        }

        public async Task UpdateAsync(Vehicle vehicle)
        {
            await _collection.ReplaceOneAsync(x => x.Id == vehicle.Id, vehicle.ToDocument());
        }

        public async Task<bool> DeleteAsync(Guid id)
        {
            var result = await _collection.DeleteOneAsync(x => x.Id == id);
            return result.DeletedCount > 0;
        }
    }
}