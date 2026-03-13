namespace VehicleInventory.Application.Models;

/// <summary>
/// Data for a contact inquiry notification (e.g. email). No persistence dependency.
/// </summary>
public record ContactInquiryMessage(
    string VehicleId,
    string VehicleTitle,
    string? Name,
    string ContactMethod,
    string? Phone,
    string? Email,
    string Timeframe,
    string? Message,
    DateTime CreatedAtUtc);
