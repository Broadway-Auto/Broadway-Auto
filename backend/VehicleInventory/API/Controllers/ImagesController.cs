using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;
using MongoDB.Driver.GridFS;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.API.Controllers;

/// <summary>
/// Serves vehicle images stored in the database (GridFS). Use these URLs in Vehicle.ImageUrls.
/// </summary>
[ApiController]
[Asp.Versioning.ApiVersionAttribute("1.0")]
[Route("api/v{version:apiVersion}/images")]
public class ImagesController : ControllerBase
{
    private readonly IImageStorageService _imageStorage;

    public ImagesController(IImageStorageService imageStorage)
    {
        _imageStorage = imageStorage;
    }

    [HttpGet("{id}")]
    [ResponseCache(Duration = 86400, Location = ResponseCacheLocation.Any)] // 1 day
    public async Task<IActionResult> GetImage(string id, CancellationToken cancellationToken)
    {
        var result = await _imageStorage.GetAsync(id, cancellationToken);
        if (result == null)
            return NotFound();

        var (content, contentType) = result.Value;
        return File(content, contentType, enableRangeProcessing: true);
    }

    // THIS IS A MAINTENANCE ENDPOINT FOR COMPRESSING EXISTING VEHICLE IMAGES. IT IS COMMENTED OUT BY DEFAULT TO PREVENT ACCIDENTAL USE. UNCOMMENT AND PROTECT WITH AUTHORIZATION IF YOU WANT TO RUN IT.
    // [HttpPost("maintenance/compress-existing")]
    // // [Authorize(Roles = "Owner")] // Keep protected with your admin auth!
    // public async Task<IActionResult> CompressExistingImages(
    //     [FromServices] MongoDbContext db,
    //     [FromServices] IImageStorageService imageStorage,
    //     CancellationToken cancellationToken)
    // {
    //     var vehiclesCollection = db.GetCollection<VehicleDocument>("Vehicles");
    //     var bucket = db.GetVehicleImagesBucket();
    //     var allVehicles = await vehiclesCollection.Find(_ => true).ToListAsync(cancellationToken);

    //     int compressedCount = 0;
    //     long bytesSaved = 0;
    //     var activeObjectIds = new HashSet<ObjectId>();

    //     foreach (var vehicle in allVehicles)
    //     {
    //         if (vehicle.ImageUrls == null || vehicle.ImageUrls.Count == 0)
    //             continue;

    //         bool vehicleModified = false;
    //         var updatedUrls = new List<string>(vehicle.ImageUrls.Count);

    //         foreach (var url in vehicle.ImageUrls)
    //         {
    //             const string prefix = "/api/v1/images/";
    //             var rawId = url.StartsWith(prefix) ? url.Substring(prefix.Length) : url;

    //             if (!ObjectId.TryParse(rawId, out var oldObjectId))
    //             {
    //                 updatedUrls.Add(url);
    //                 continue;
    //             }

    //             try
    //             {
    //                 // 1. Download existing image from GridFS
    //                 using var downloadStream = await bucket.OpenDownloadStreamAsync(oldObjectId, cancellationToken: cancellationToken);
    //                 long originalSize = downloadStream.FileInfo.Length;

    //                 // Skip if already small (e.g., under 400 KB)
    //                 if (originalSize <= 400_000)
    //                 {
    //                     updatedUrls.Add(url);
    //                     activeObjectIds.Add(oldObjectId);
    //                     continue;
    //                 }

    //                 // 2. Save compressed version using your updated GridFSImageStorageService
    //                 var originalName = downloadStream.FileInfo.Filename;
    //                 var newUrl = await imageStorage.SaveAsync(downloadStream, "image/jpeg", originalName, cancellationToken);
    //                 var newRawId = newUrl.Substring(prefix.Length);
    //                 var newObjectId = ObjectId.Parse(newRawId);

    //                 // 3. Delete old uncompressed file + chunks from GridFS
    //                 await imageStorage.DeleteAsync(url, cancellationToken);

    //                 updatedUrls.Add(newUrl);
    //                 activeObjectIds.Add(newObjectId);
    //                 vehicleModified = true;
    //                 compressedCount++;
    //                 bytesSaved += originalSize; // Approximate before new size
    //             }
    //             catch (GridFSFileNotFoundException)
    //             {
    //                 // Clean up broken URL reference if file is already gone
    //                 vehicleModified = true;
    //             }
    //         }

    //         if (vehicleModified)
    //         {
    //             var update = Builders<VehicleDocument>.Update.Set(x => x.ImageUrls, updatedUrls);
    //             await vehiclesCollection.UpdateOneAsync(x => x.Id == vehicle.Id, update, cancellationToken: cancellationToken);
    //         }
    //     }

    //     // 4. Clean up any remaining orphaned files & chunks not linked to any vehicle
    //     var allFiles = await bucket.Find(Builders<GridFSFileInfo>.Filter.Empty).ToListAsync(cancellationToken);
    //     int orphansDeleted = 0;

    //     foreach (var file in allFiles)
    //     {
    //         if (!activeObjectIds.Contains(file.Id))
    //         {
    //             await bucket.DeleteAsync(file.Id, cancellationToken);
    //             orphansDeleted++;
    //         }
    //     }

    //     return Ok(new
    //     {
    //         CompressedImages = compressedCount,
    //         OrphanedImagesDeleted = orphansDeleted,
    //         OriginalBytesProcessed = bytesSaved
    //     });
    // }
}
