namespace VehicleInventory.Application.Services;

/// <summary>
/// Stores and retrieves vehicle images. Implementations may use GridFS (DB) or the filesystem.
/// </summary>
public interface IImageStorageService
{
    /// <summary>
    /// Saves image content and returns a URL path to use in Vehicle.ImageUrls (e.g. /api/v1/images/{id}).
    /// </summary>
    Task<string> SaveAsync(Stream content, string contentType, string? fileName, CancellationToken cancellationToken = default);

    /// <summary>
    /// Gets the content and content type of an image by id (the id from the URL path).
    /// Returns null if not found.
    /// </summary>
    Task<(Stream Content, string ContentType)?> GetAsync(string id, CancellationToken cancellationToken = default);

    /// <summary>
    /// Deletes an image by its id or URL path.
    /// </summary>
    Task DeleteAsync(string idOrUrl, CancellationToken cancellationToken = default);

}
