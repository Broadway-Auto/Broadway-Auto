using ImageMagick;
using MongoDB.Bson;
using MongoDB.Driver.GridFS;
// using SixLabors.ImageSharp;
// using SixLabors.ImageSharp.Formats.Jpeg;
// using SixLabors.ImageSharp.Processing;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence;

namespace VehicleInventory.Infrastructure.Services;

/// <summary>
/// Stores vehicle images in MongoDB GridFS so they travel with the database (no local /uploads folder).
/// </summary>
public class GridFSImageStorageService(MongoDbContext db) : IImageStorageService
{
    private readonly MongoDbContext _db = db;
    private const string UrlPrefix = "/api/v1/images/";
    private const uint MaxImageWidth = 1600; // Maximum width for the image
    private const uint MaxImageHeight = 0; // Maximum height for the image
    private const uint JpegQuality = 80; // JPEG quality (0-100)

   public async Task<string> SaveAsync(Stream content, string contentType, string? fileName, CancellationToken cancellationToken = default)
    {
        var bucket = _db.GetVehicleImagesBucket();
        var id = ObjectId.GenerateNewId();

        #region Image Processing Magick

        // Magick .NET is used here for better EXIF orientation handling
        using var image = new MagickImage(content);  
        
        // Apply EXIF orientation correction so that images are displayed correctly regardless of how they were taken
        image.AutoOrient();

        // Shrink large images while maintaining aspect ratio
        if (image.Width > MaxImageWidth)
            image.Resize(MaxImageWidth, 0); // Resize while maintaining aspect ratio

        image.Strip(); // Remove EXIF metadata to reduce file size

        image.Format = MagickFormat.Jpeg; // Convert to JPEG format
        image.Quality = JpegQuality; // Set JPEG quality

        await using var compressedStream = new MemoryStream();
        await image.WriteAsync(compressedStream, cancellationToken);
        compressedStream.Position = 0; // Reset the stream position to the beginning

        var baseName = string.IsNullOrWhiteSpace(fileName) ? id.ToString() : Path.GetFileNameWithoutExtension(fileName);
        var finalFileName = $"{baseName}.jpg";

        var options = new GridFSUploadOptions
        {
            Metadata = new BsonDocument { { "contentType", "image/jpeg" } }
        };

        await bucket.UploadFromStreamAsync(id, finalFileName, compressedStream, options, cancellationToken);
        return UrlPrefix + id.ToString();

        #endregion

        #region Image Processing Sharp
        // Load the image from the stream
        //using var image = await Image.LoadAsync(content, cancellationToken);
        
        // Apply EXIF orientation correction so that images are displayed correctly regardless of how they were taken
        // image.Mutate(x => {

        //     x.AutoOrient();

        //     if (image.Width > MaxImageWidth || (MaxImageHeight > 0 && image.Height > MaxImageHeight))
        //     {
        //         x.Resize(new ResizeOptions
        //         {
        //             Mode = ResizeMode.Max,
        //             Size = new Size(MaxImageWidth, MaxImageHeight)
        //         });
        //     }
        // });

        // // Shrink Large phone while keeping aspect ratio
        // image.Mutate(x => x.Resize(new ResizeOptions 
        // {
        //     Mode = ResizeMode.Max,
        //     Size = new Size(MaxImageWidth, MaxImageHeight)
        // }));

        // // Save the image to a new memory stream in JPEG format with specified quality
        // await using var compressedStream = new MemoryStream();
        // var encoder = new JpegEncoder { Quality = JpegQuality };
        // await image.SaveAsync(compressedStream, encoder, cancellationToken);
        // compressedStream.Position = 0; // Reset the stream position to the beginning

        // // Normalize filename and metadata to match the content type and ensure a valid extension

        // // Save the compressed image to GridFS
        // var baseName = string.IsNullOrWhiteSpace(fileName) ? id.ToString() : Path.GetFileNameWithoutExtension(fileName);
        // // var extension = Path.GetExtension(fileName ?? string.Empty).ToLowerInvariant();
        // // if (string.IsNullOrWhiteSpace(extension) || !new[] { ".jpg", ".jpeg", ".png", ".gif", ".bmp" }.Contains(extension))
        // // {
        // //     extension = ".jpg"; // Default to .jpg if no valid extension is provided
        // // }

        // // var filename = string.IsNullOrWhiteSpace(fileName) ? id + ".bin" : fileName;

        // // var options = new GridFSUploadOptions
        // // {
        // //     Metadata = new BsonDocument { { "contentType", contentType } }
        // // };

        // // await bucket.UploadFromStreamAsync(id, filename, content, options, cancellationToken);
        // // return UrlPrefix + id.ToString();
        // var finalFileName = $"{baseName}.jpg";

        // var options = new GridFSUploadOptions
        // {
        //     Metadata = new BsonDocument { { "contentType", "image/jpeg" } }
        // };

        // // 5. Upload compressedStream (not content!)
        // await bucket.UploadFromStreamAsync(id, finalFileName, compressedStream, options, cancellationToken);
        // return UrlPrefix + id.ToString();

        #endregion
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

    public async Task DeleteAsync(string idOrUrl, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(idOrUrl))
            return;

        // Extract the id from the URL if it starts with the prefix
        var id = idOrUrl.StartsWith(UrlPrefix) ? idOrUrl.Substring(UrlPrefix.Length) : idOrUrl;

        if (!ObjectId.TryParse(id, out var objectId))
            return;

        var bucket = _db.GetVehicleImagesBucket();
        try
        {
            await bucket.DeleteAsync(objectId, cancellationToken);
        }
        catch (GridFSFileNotFoundException)
        {
            // Ignore if the file does not exist
        }
    }
}
