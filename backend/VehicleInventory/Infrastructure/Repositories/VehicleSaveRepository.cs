using MongoDB.Driver;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories;

public class VehicleSaveRepository : IVehicleSaveRepository
{
    private readonly IMongoCollection<VehicleSaveDocument> _collection;

    public VehicleSaveRepository(MongoDbContext context)
    {
        _collection = context.GetCollection<VehicleSaveDocument>("vehicleSaves");
    }

    public async Task<bool> TryRegisterSaveAsync(Guid vehicleId, string visitorId, string environment, CancellationToken cancellationToken = default)
    {
        var id = CreateId(vehicleId, visitorId, environment);
        try
        {
            await _collection.InsertOneAsync(
                new VehicleSaveDocument
                {
                    Id = id,
                    VehicleId = vehicleId,
                    VisitorId = visitorId,
                    Environment = environment,
                    CreatedUtc = DateTime.UtcNow
                },
                cancellationToken: cancellationToken);
            return true;
        }
        catch (MongoWriteException ex) when (ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
        {
            return false;
        }
    }

    public async Task<bool> TryUnregisterSaveAsync(Guid vehicleId, string visitorId, string environment, CancellationToken cancellationToken = default)
    {
        var id = CreateId(vehicleId, visitorId, environment);
        var result = await _collection.DeleteOneAsync(x => x.Id == id, cancellationToken);
        return result.DeletedCount > 0;
    }

    /// <summary>Deterministic id so upserts are idempotent per visitor/vehicle/env.</summary>
    private static Guid CreateId(Guid vehicleId, string visitorId, string environment)
    {
        Span<byte> bytes = stackalloc byte[16];
        System.Security.Cryptography.MD5.HashData(
            System.Text.Encoding.UTF8.GetBytes($"{environment}\n{vehicleId:N}\n{visitorId}"),
            bytes);
        return new Guid(bytes);
    }
}
