using Microsoft.AspNetCore.Mvc;
using VehicleInventory.Application.Services;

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
}
