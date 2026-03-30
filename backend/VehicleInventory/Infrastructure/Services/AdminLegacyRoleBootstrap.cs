using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using MongoDB.Driver;
using VehicleInventory.Domain.Models;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.Infrastructure.Services;

/// <summary>One-time style migration: admins without a role become Owner (legacy installs).</summary>
public class AdminLegacyRoleBootstrap : IHostedService
{
    private readonly IServiceProvider _services;

    public AdminLegacyRoleBootstrap(IServiceProvider services)
    {
        _services = services;
    }

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        using var scope = _services.CreateScope();
        var ctx = scope.ServiceProvider.GetRequiredService<MongoDbContext>();
        var coll = ctx.AdminUsers;

        var missingRole = Builders<AdminUserDocument>.Filter.Or(
            Builders<AdminUserDocument>.Filter.Exists(x => x.Role, false),
            Builders<AdminUserDocument>.Filter.Eq(x => x.Role, ""),
            Builders<AdminUserDocument>.Filter.Eq(x => x.Role, (string?)null));

        var count = await coll.CountDocumentsAsync(missingRole, cancellationToken: cancellationToken);
        if (count == 0) return;

        await coll.UpdateManyAsync(
            missingRole,
            Builders<AdminUserDocument>.Update.Set(x => x.Role, AdminRoles.Owner),
            cancellationToken: cancellationToken);
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
