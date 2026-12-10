using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VehicleInventory.API;
using VehicleInventory.Application.Services;

namespace VehicleInventory.API.Controllers;

/// <summary>
/// Handles image uploads for vehicle listings. Images are stored in the database (GridFS) so they move with the data.
/// Returns URLs to use in Vehicle.ImageUrls (e.g. /api/v1/images/{id}).
/// </summary>
[ApiController]
[Asp.Versioning.ApiVersionAttribute("1.0")]
[Route("api/v{version:apiVersion}/upload")]
public class UploadController : ControllerBase
{
    private readonly IImageStorageService _imageStorage;
    private readonly IAdminAuditService _audit;
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
    private static readonly string[] AllowedContentTypes = { "image/jpeg", "image/png", "image/gif", "image/webp" };
    private const int MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB per file

    public UploadController(IImageStorageService imageStorage, IAdminAuditService audit)
    {
        _imageStorage = imageStorage;
        _audit = audit;
    }

    private string Actor => User.Identity?.Name ?? "";

    /// <summary>
    /// Upload one or more vehicle images. Returns a list of URLs to use in Vehicle.ImageUrls (stored in DB).
    /// </summary>
    [HttpPost("images")]
    [Authorize(Roles = "Admin")]
    [RequestSizeLimit(50 * 1024 * 1024)] // 50 MB total request
    [RequestFormLimits(MultipartBodyLengthLimit = 50 * 1024 * 1024, ValueCountLimit = 2048)]
    public async Task<IActionResult> UploadImages([FromForm] IFormFileCollection? files, CancellationToken cancellationToken = default)
    {
        if (files == null || files.Count == 0)
            return BadRequest("No files provided. Send multipart/form-data with field name 'files' and one or more image files.");

        var urls = new List<string>();

        foreach (var file in files)
        {
            if (file.Length == 0) continue;
            if (file.Length > MaxFileSizeBytes)
                return BadRequest($"File '{file.FileName}' exceeds maximum size of 10 MB.");

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (string.IsNullOrEmpty(ext) || !AllowedExtensions.Contains(ext))
                ext = ".jpg";

            var contentType = file.ContentType;
            if (string.IsNullOrEmpty(contentType) || !AllowedContentTypes.Contains(contentType, StringComparer.OrdinalIgnoreCase))
                contentType = ext switch
                {
                    ".png" => "image/png",
                    ".gif" => "image/gif",
                    ".webp" => "image/webp",
                    _ => "image/jpeg"
                };

            var safeFileName = $"{Guid.NewGuid():N}{ext}";
            await using var stream = file.OpenReadStream();
            var url = await _imageStorage.SaveAsync(stream, contentType, safeFileName, cancellationToken);
            urls.Add(url);
        }

        if (urls.Count == 0)
            return BadRequest("No valid image files to upload.");

        _audit.Log(Actor, AuditActions.ImagesUploaded, "Image", null, $"{urls.Count} file(s)");
        return Ok(new { urls });
    }
}
