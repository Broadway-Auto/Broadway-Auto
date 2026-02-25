using MongoDB.Driver;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Persistence
{
    public static class MongoIndexConfigurator
    {
        public static void EnsureIndexes(IMongoCollection<VehicleDocument> collection)
        {
            var indexKeys = Builders<VehicleDocument>.IndexKeys
             .Ascending(v => v.Environment)
             .Ascending(v => v.Id);

            var indexModel = new CreateIndexModel<VehicleDocument>(indexKeys, new CreateIndexOptions
            {
                Name = "Environment_Id_Index",
            });

            collection.Indexes.CreateOne(indexModel);
        }
    }
}
