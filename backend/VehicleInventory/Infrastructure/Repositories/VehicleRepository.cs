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

            if (!criteria.IncludeArchived)
                filter &= filterBuilder.Ne(x => x.IsArchived, true); // Exclude sold/archived; missing field treated as not archived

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

            if (criteria.MinMileage.HasValue)
                filter &= filterBuilder.Gte(x => x.Mileage, criteria.MinMileage.Value);

            if (criteria.MaxMileage.HasValue)
                filter &= filterBuilder.Lte(x => x.Mileage, criteria.MaxMileage.Value);

            if (criteria.Transmission.HasValue)
                filter &= filterBuilder.Eq(x => x.Transmission, criteria.Transmission.Value.ToString());

            if (criteria.FuelType.HasValue)
                filter &= filterBuilder.Eq(x => x.FuelType, criteria.FuelType.Value.ToString());

            if (criteria.Title.HasValue)
                filter &= filterBuilder.Eq(x => x.Title, criteria.Title.Value.ToString());

            if (!string.IsNullOrWhiteSpace(criteria.Engine))
                filter &= filterBuilder.Eq(x => x.Engine, criteria.Engine);

            if (criteria.Drive.HasValue)
            {
                var driveStr = criteria.Drive.Value.ToString()?.TrimStart('_');
                filter &= filterBuilder.Eq(x => x.Drive, driveStr);
            }

            if (!string.IsNullOrWhiteSpace(criteria.VIN))
                filter &= filterBuilder.Eq(x => x.VIN, criteria.VIN);

            if (!string.IsNullOrWhiteSpace(criteria.Exterior))
                filter &= filterBuilder.Eq(x => x.Exterior, criteria.Exterior);

            if (!string.IsNullOrWhiteSpace(criteria.Interior))
                filter &= filterBuilder.Eq(x => x.Interior, criteria.Interior);

            if (criteria.Doors.HasValue)
                filter &= filterBuilder.Eq(x => x.Doors, criteria.Doors.Value);

            if (criteria.Seats.HasValue)
                filter &= filterBuilder.Eq(x => x.Seats, criteria.Seats.Value);

            if (criteria.MpgCity.HasValue)
                filter &= filterBuilder.Eq(x => x.MpgCity, criteria.MpgCity.Value);

            if (criteria.MpgHighway.HasValue)
                filter &= filterBuilder.Eq(x => x.MpgHighway, criteria.MpgHighway.Value);

            if (criteria.MpgCombined.HasValue)
                filter &= filterBuilder.Eq(x => x.MpgCombined, criteria.MpgCombined.Value);

            if (criteria.Horsepower.HasValue)
                filter &= filterBuilder.Eq(x => x.Horsepower, criteria.Horsepower.Value);

            if (criteria.Torque.HasValue)
                filter &= filterBuilder.Eq(x => x.Torque, criteria.Torque.Value);

            if (criteria.Cylinders.HasValue)
                filter &= filterBuilder.Eq(x => x.Cylinders, criteria.Cylinders.Value);

            if (criteria.StockNumber.HasValue)
                filter &= filterBuilder.Eq(x => x.StockNumber, criteria.StockNumber.Value);

            if (!string.IsNullOrWhiteSpace(criteria.Description))
                filter &= filterBuilder.Eq(x => x.Description, criteria.Description);

            if (!string.IsNullOrWhiteSpace(criteria.Comments))
                filter &= filterBuilder.Eq(x => x.Comments, criteria.Comments);

            var docs = await _collection.Find(filter).ToListAsync();

            return [.. docs.Select(d => d.ToDomain())];
        }

        public async Task<Vehicle?> GetByIdAsync(Guid id, bool recordView = false)
        {
            if (recordView)
            {
                var filter = Builders<VehicleDocument>.Filter.And(
                    Builders<VehicleDocument>.Filter.Eq(x => x.Id, id),
                    Builders<VehicleDocument>.Filter.Eq(x => x.Environment, _environment.EnvironmentName));
                var update = Builders<VehicleDocument>.Update.Inc(x => x.ViewCount, 1);
                var options = new FindOneAndUpdateOptions<VehicleDocument> { ReturnDocument = ReturnDocument.After };
                var doc = await _collection.FindOneAndUpdateAsync(filter, update, options);
                return doc?.ToDomain();
            }

            var docRead = await _collection.Find(x => x.Id == id && x.Environment == _environment.EnvironmentName).FirstOrDefaultAsync();
            return docRead?.ToDomain();
        }

        public async Task AdjustSaveCountAsync(Guid vehicleId, int delta)
        {
            if (delta == 0) return;

            var filterBase = Builders<VehicleDocument>.Filter.And(
                Builders<VehicleDocument>.Filter.Eq(x => x.Id, vehicleId),
                Builders<VehicleDocument>.Filter.Eq(x => x.Environment, _environment.EnvironmentName));

            if (delta > 0)
            {
                await _collection.UpdateOneAsync(filterBase, Builders<VehicleDocument>.Update.Inc(x => x.SaveCount, delta));
                return;
            }

            var filter = Builders<VehicleDocument>.Filter.And(filterBase, Builders<VehicleDocument>.Filter.Gt(x => x.SaveCount, 0));
            await _collection.UpdateOneAsync(filter, Builders<VehicleDocument>.Update.Inc(x => x.SaveCount, delta));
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

        //public async Task DeleteImageAsync(string imageUrl)
        //{
        //    if (string.IsNullOrWhiteSpace(imageUrl))
        //        return;

        //    // Extract the id from the URL if it starts with the prefix
        //    var id = imageUrl.StartsWith("/api/v1/images/") ? imageUrl.Substring("/api/v1/images/".Length) : imageUrl;

        //    if (!ObjectId.TryParse(id, out var objectId))
        //        return;

        //    var bucket = new MongoDB.Driver.GridFS.GridFSBucket(_collection.Database);
        //    await bucket.DeleteAsync(objectId);
        //}
    }
}