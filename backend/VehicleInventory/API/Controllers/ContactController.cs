using Microsoft.AspNetCore.Mvc;
using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.Application.Models;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Persistence.Documents;

namespace VehicleInventory.API.Controllers;

[ApiController]
[Asp.Versioning.ApiVersionAttribute("1.0")]
[Route("api/v{version:apiVersion}/contact")]
public class ContactController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly IContactNotificationService _notificationService;

    public ContactController(MongoDbContext db, IContactNotificationService notificationService)
    {
        _db = db;
        _notificationService = notificationService;
    }

    /// <summary>
    /// Submit a contact inquiry about a vehicle. Stored in the database for staff to follow up.
    /// No authentication required.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SubmitInquiry([FromBody] ContactInquiryRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.VehicleId) || string.IsNullOrWhiteSpace(request.VehicleTitle))
            return BadRequest("VehicleId and VehicleTitle are required.");
        if (string.IsNullOrWhiteSpace(request.ContactMethod))
            return BadRequest("ContactMethod is required.");
        if (string.IsNullOrWhiteSpace(request.Timeframe))
            return BadRequest("Timeframe is required.");

        var doc = new VehicleInquiryDocument
        {
            VehicleId = request.VehicleId.Trim(),
            VehicleTitle = request.VehicleTitle.Trim(),
            Name = request.Name?.Trim(),
            ContactMethod = request.ContactMethod.Trim(),
            Phone = request.Phone?.Trim(),
            Email = request.Email?.Trim(),
            Timeframe = request.Timeframe.Trim(),
            Message = request.Message?.Trim(),
            CreatedAtUtc = DateTime.UtcNow
        };

        await _db.Inquiries.InsertOneAsync(doc, cancellationToken: cancellationToken);

        var message = new ContactInquiryMessage(
            doc.VehicleId,
            doc.VehicleTitle,
            doc.Name,
            doc.ContactMethod,
            doc.Phone,
            doc.Email,
            doc.Timeframe,
            doc.Message,
            doc.CreatedAtUtc);
        await _notificationService.SendInquiryNotificationAsync(message, cancellationToken);

        return NoContent();
    }
}
