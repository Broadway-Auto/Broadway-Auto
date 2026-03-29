using System.Text.RegularExpressions;
using MongoDB.Bson;
using MongoDB.Driver;
using VehicleInventory.Application.Services;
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
        // Case-insensitive match so "Admin" and "admin" are the same login
        var filter = Builders<AdminUserDocument>.Filter.Regex(
            x => x.Username,
            new BsonRegularExpression("^" + Regex.Escape(normalized) + "$", "i"));
        return await _collection.Find(filter).FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<AdminUserDocument> CreateAsync(string username, string passwordHash, CancellationToken cancellationToken = default)
    {
        var normalized = username.Trim();
        if (string.IsNullOrEmpty(normalized))
            throw new ArgumentException("Username is required.", nameof(username));
        if (string.IsNullOrEmpty(passwordHash))
            throw new ArgumentException("Password hash is required.", nameof(passwordHash));

        // Check case-insensitively to avoid "Admin" and "admin" as two users
        var existing = await FindByUsernameAsync(normalized, cancellationToken);
        if (existing != null)
            throw new InvalidOperationException($"An admin with that username already exists.");

        var doc = new AdminUserDocument
        {
            Id = ObjectId.GenerateNewId().ToString(),
            Username = normalized,
            PasswordHash = passwordHash,
            CreatedAtUtc = DateTime.UtcNow
        };
        await _collection.InsertOneAsync(doc, cancellationToken: cancellationToken);
        return doc;
    }

    public async Task<long> CountAsync(CancellationToken cancellationToken = default)
    {
        return await _collection.CountDocumentsAsync(FilterDefinition<AdminUserDocument>.Empty, cancellationToken: cancellationToken);
    }
}
