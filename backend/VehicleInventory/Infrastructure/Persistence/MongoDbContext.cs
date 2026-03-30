using Microsoft.Extensions.Options;
using MongoDB.Driver;
using MongoDB.Driver.GridFS;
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

        public IMongoCollection<VehicleDocument> Vehicles
            => GetCollection<VehicleDocument>("vehicles");

        public IMongoCollection<AdminUserDocument> AdminUsers
            => GetCollection<AdminUserDocument>("adminUsers");

        public IMongoCollection<AdminAuditLogDocument> AdminAuditLogs
            => GetCollection<AdminAuditLogDocument>("adminAuditLogs");

        public IMongoCollection<VehicleInquiryDocument> Inquiries
            => GetCollection<VehicleInquiryDocument>("inquiries");

        /// <summary>
        /// GridFS bucket for vehicle images (stored in DB so they move with the data).
        /// </summary>
        public IGridFSBucket GetVehicleImagesBucket()
            => new GridFSBucket(_database, new GridFSBucketOptions { BucketName = "vehicleImages" });
    }
}