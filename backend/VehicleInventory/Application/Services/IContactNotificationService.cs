using VehicleInventory.Application.Models;

namespace VehicleInventory.Application.Services;

/// <summary>
/// Sends notifications when a contact inquiry is received (e.g. email to staff).
/// If not configured or sending fails, the inquiry is still stored; implementors should log and not throw.
/// </summary>
public interface IContactNotificationService
{
    /// <summary>
    /// Send a notification for the given inquiry (e.g. email). Best-effort; failures should be logged, not thrown.
    /// </summary>
    Task SendInquiryNotificationAsync(ContactInquiryMessage message, CancellationToken cancellationToken = default);
}
