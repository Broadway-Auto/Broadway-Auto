using Microsoft.AspNetCore.Mvc;

namespace VehicleInventory.API.Controllers;

/// <summary>
/// Handles image uploads for vehicle listings. Uploaded files are stored on disk and URLs are returned for use in ImageUrls.
/// </summary>
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/upload")]
public class UploadController : ControllerBase
{
    private readonly IWebHostEnvironment _env;
    private const string UploadSubfolder = "vehicles";
    private const string UrlPrefix = "/uploads/vehicles/";
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
    private const int MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB per file

    public UploadController(IWebHostEnvironment env)
    {
        _env = env;
    }

    /// <summary>
    /// Upload one or more vehicle images. Returns a list of URLs to use in Vehicle.ImageUrls.
    /// </summary>
    [HttpPost("images")]
    [RequestSizeLimit(50 * 1024 * 1024)] // 50 MB total request
    [RequestFormLimits(MultipartBodyLengthLimit = 50 * 1024 * 1024, ValueCountLimit = 2048)]
    public async Task<IActionResult> UploadImages([FromForm] IFormFileCollection? files, CancellationToken cancellationToken = default)
    {
        if (files == null || files.Count == 0)
            return BadRequest("No files provided. Send multipart/form-data with field name 'files' and one or more image files.");

        var uploadDir = Path.Combine(_env.ContentRootPath, "uploads", UploadSubfolder);
        Directory.CreateDirectory(uploadDir);

        var urls = new List<string>();

        foreach (var file in files)
        {
            if (file.Length == 0) continue;
            if (file.Length > MaxFileSizeBytes)
                return BadRequest($"File '{file.FileName}' exceeds maximum size of 10 MB.");

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (string.IsNullOrEmpty(ext) || !AllowedExtensions.Contains(ext))
                ext = ".jpg";

            var safeFileName = $"{Guid.NewGuid():N}{ext}";
            var filePath = Path.Combine(uploadDir, safeFileName);

            await using (var stream = new FileStream(filePath, FileMode.Create, FileAccess.Write, FileShare.None, bufferSize: 4096, useAsync: true))
            {
                await file.CopyToAsync(stream, cancellationToken);
            }

            urls.Add(UrlPrefix + safeFileName);
        }

        if (urls.Count == 0)
            return BadRequest("No valid image files to upload.");

        return Ok(new { urls });
    }
}
