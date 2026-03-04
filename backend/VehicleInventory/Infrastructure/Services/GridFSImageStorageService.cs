using MongoDB.Bson;
using MongoDB.Driver.GridFS;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence;

namespace VehicleInventory.Infrastructure.Services;

/// <summary>
/// Stores vehicle images in MongoDB GridFS so they travel with the database (no local /uploads folder).
/// </summary>
public class GridFSImageStorageService : IImageStorageService
{
    private readonly MongoDbContext _db;
    private const string UrlPrefix = "/api/v1/images/";

    public GridFSImageStorageService(MongoDbContext db)
    {
        _db = db;
    }

    public async Task<string> SaveAsync(Stream content, string contentType, string? fileName, CancellationToken cancellationToken = default)
    {
        var bucket = _db.GetVehicleImagesBucket();
        var id = ObjectId.GenerateNewId();
        var filename = string.IsNullOrWhiteSpace(fileName) ? id + ".bin" : fileName;

        var options = new GridFSUploadOptions
        {
            Metadata = new BsonDocument { { "contentType", contentType } }
        };

        await bucket.UploadFromStreamAsync(id, filename, content, options, cancellationToken);
        return UrlPrefix + id.ToString();
    }

    public async Task<(Stream Content, string ContentType)?> GetAsync(string id, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(id) || !ObjectId.TryParse(id, out var objectId))
            return null;

        var bucket = _db.GetVehicleImagesBucket();

        try
        {
            var stream = await bucket.OpenDownloadStreamAsync(objectId, cancellationToken: cancellationToken);
            var contentType = "application/octet-stream";
            if (stream.FileInfo.Metadata != null && stream.FileInfo.Metadata.Contains("contentType"))
                contentType = stream.FileInfo.Metadata["contentType"].AsString;
            return (stream, contentType);
        }
        catch (GridFSFileNotFoundException)
        {
            return null;
        }
    }
}
