using MongoDB.Driver;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories;

public class AdminAuditLogRepository : IAdminAuditLogRepository
{
    private readonly IMongoCollection<AdminAuditLogDocument> _collection;

    public AdminAuditLogRepository(MongoDbContext context)
    {
        _collection = context.AdminAuditLogs;
    }

    public async Task InsertAsync(AdminAuditLogDocument doc, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(doc.Id))
            doc.Id = MongoDB.Bson.ObjectId.GenerateNewId().ToString();
        await _collection.InsertOneAsync(doc, cancellationToken: cancellationToken);
    }

    public async Task<IReadOnlyList<AdminAuditLogDocument>> ListRecentAsync(int take, CancellationToken cancellationToken = default)
    {
        var n = Math.Clamp(take, 1, 500);
        var list = await _collection.Find(FilterDefinition<AdminAuditLogDocument>.Empty)
            .SortByDescending(x => x.AtUtc)
            .Limit(n)
            .ToListAsync(cancellationToken);
        return list;
    }
}
