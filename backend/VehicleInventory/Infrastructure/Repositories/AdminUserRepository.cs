using System.Text.RegularExpressions;
using MongoDB.Bson;
using MongoDB.Driver;
using VehicleInventory.Application.Services;
using VehicleInventory.Domain.Models;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Repositories;

public class AdminUserRepository : IAdminUserRepository
{
    private readonly IMongoCollection<AdminUserDocument> _collection;

    public AdminUserRepository(MongoDbContext context)
    {
        _collection = context.AdminUsers;
    }

    public async Task<AdminUserDocument?> FindByUsernameAsync(string username, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(username)) return null;
        var normalized = username.Trim();
        var filter = Builders<AdminUserDocument>.Filter.Regex(
            x => x.Username,
            new BsonRegularExpression("^" + Regex.Escape(normalized) + "$", "i"));
        return await _collection.Find(filter).FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<AdminUserDocument?> FindByIdAsync(string id, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(id)) return null;
        return await _collection.Find(x => x.Id == id).FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<AdminUserDocument>> ListAllAsync(CancellationToken cancellationToken = default)
    {
        return await _collection.Find(FilterDefinition<AdminUserDocument>.Empty)
            .SortBy(x => x.Username)
            .ToListAsync(cancellationToken);
    }

    public async Task<AdminUserDocument> CreateAsync(string username, string passwordHash, string role, CancellationToken cancellationToken = default)
    {
        var normalized = username.Trim();
        if (string.IsNullOrEmpty(normalized))
            throw new ArgumentException("Username is required.", nameof(username));
        if (string.IsNullOrEmpty(passwordHash))
            throw new ArgumentException("Password hash is required.", nameof(passwordHash));

        var existing = await FindByUsernameAsync(normalized, cancellationToken);
        if (existing != null)
            throw new InvalidOperationException($"An admin with that username already exists.");

        var doc = new AdminUserDocument
        {
            Id = ObjectId.GenerateNewId().ToString(),
            Username = normalized,
            PasswordHash = passwordHash,
            CreatedAtUtc = DateTime.UtcNow,
            Role = AdminRoles.NormalizeOrDefault(role)
        };
        await _collection.InsertOneAsync(doc, cancellationToken: cancellationToken);
        return doc;
    }

    public Task<long> CountAsync(CancellationToken cancellationToken = default)
        => _collection.CountDocumentsAsync(FilterDefinition<AdminUserDocument>.Empty, cancellationToken: cancellationToken);

    public Task<long> CountOwnersAsync(CancellationToken cancellationToken = default)
        => _collection.CountDocumentsAsync(
            Builders<AdminUserDocument>.Filter.Regex(x => x.Role, new BsonRegularExpression("^Owner$", "i")),
            cancellationToken: cancellationToken);

    public async Task<bool> DeleteByIdAsync(string id, CancellationToken cancellationToken = default)
    {
        var res = await _collection.DeleteOneAsync(x => x.Id == id, cancellationToken);
        return res.DeletedCount > 0;
    }

    public async Task<bool> UpdatePasswordHashAsync(string id, string passwordHash, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(passwordHash)) return false;
        var res = await _collection.UpdateOneAsync(
            x => x.Id == id,
            Builders<AdminUserDocument>.Update.Set(x => x.PasswordHash, passwordHash),
            cancellationToken: cancellationToken);
        return res.ModifiedCount > 0 || res.MatchedCount > 0;
    }

    public async Task<bool> UpdateRoleAsync(string id, string role, CancellationToken cancellationToken = default)
    {
        var normalized = AdminRoles.NormalizeOrDefault(role);
        var res = await _collection.UpdateOneAsync(
            x => x.Id == id,
            Builders<AdminUserDocument>.Update.Set(x => x.Role, normalized),
            cancellationToken: cancellationToken);
        return res.ModifiedCount > 0 || res.MatchedCount > 0;
    }

    public async Task TouchLastSeenByUsernameAsync(string username, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(username)) return;
        var normalized = username.Trim();
        var filter = Builders<AdminUserDocument>.Filter.Regex(
            x => x.Username,
            new BsonRegularExpression("^" + Regex.Escape(normalized) + "$", "i"));
        await _collection.UpdateOneAsync(
            filter,
            Builders<AdminUserDocument>.Update.Set(x => x.LastSeenAtUtc, DateTime.UtcNow),
            cancellationToken: cancellationToken);
    }
}
