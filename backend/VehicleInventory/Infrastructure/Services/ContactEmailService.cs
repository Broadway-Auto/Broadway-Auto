using System.Text;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MimeKit;
using VehicleInventory.Application.Models;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Settings;

namespace VehicleInventory.Infrastructure.Services;

/// <summary>
/// Sends contact inquiry notifications via SMTP. Skips sending if ContactEmail is disabled or misconfigured.
/// </summary>
public class ContactEmailService : IContactNotificationService
{
    private readonly ContactEmailSettings _settings;
    private readonly ILogger<ContactEmailService> _logger;

    public ContactEmailService(IOptions<ContactEmailSettings> settings, ILogger<ContactEmailService> logger)
    {
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task SendInquiryNotificationAsync(ContactInquiryMessage message, CancellationToken cancellationToken = default)
    {
        if (!_settings.Enabled || string.IsNullOrWhiteSpace(_settings.SmtpHost) || string.IsNullOrWhiteSpace(_settings.ToAddresses))
        {
            _logger.LogDebug("Contact email is disabled or not configured; skipping notification.");
            return;
        }

        var toList = _settings.ToAddresses.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (toList.Length == 0)
        {
            _logger.LogWarning("ContactEmail:ToAddresses is empty; skipping notification.");
            return;
        }

        var body = BuildBody(message);
        var emailMessage = new MimeMessage();
        emailMessage.From.Add(new MailboxAddress(_settings.FromName, _settings.FromAddress));
        foreach (var addr in toList)
            emailMessage.To.Add(MailboxAddress.Parse(addr));
        emailMessage.Subject = $"Vehicle inquiry: {message.VehicleTitle}";
        emailMessage.Body = new TextPart("plain") { Text = body };

        try
        {
            using var client = new SmtpClient();
            var secureSocketOptions = _settings.UseSsl ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTlsWhenAvailable;
            await client.ConnectAsync(_settings.SmtpHost, _settings.SmtpPort, secureSocketOptions, cancellationToken);
            if (!string.IsNullOrWhiteSpace(_settings.Username))
                await client.AuthenticateAsync(_settings.Username, _settings.Password ?? "", cancellationToken);
            await client.SendAsync(emailMessage, cancellationToken);
            await client.DisconnectAsync(true, cancellationToken);
            _logger.LogInformation("Contact inquiry notification sent for vehicle {VehicleId}.", message.VehicleId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send contact inquiry email for vehicle {VehicleId}. Inquiry was saved.", message.VehicleId);
            // Do not throw; inquiry is already stored.
        }
    }

    private static string BuildBody(ContactInquiryMessage m)
    {
        var sb = new StringBuilder();
        sb.AppendLine("New contact request from the vehicle listing.");
        sb.AppendLine();
        sb.AppendLine($"Vehicle: {m.VehicleTitle} (ID: {m.VehicleId})");
        sb.AppendLine($"Preferred contact: {m.ContactMethod}");
        sb.AppendLine($"Best time: {m.Timeframe}");
        if (!string.IsNullOrWhiteSpace(m.Name)) sb.AppendLine($"Name: {m.Name}");
        if (!string.IsNullOrWhiteSpace(m.Phone)) sb.AppendLine($"Phone: {m.Phone}");
        if (!string.IsNullOrWhiteSpace(m.Email)) sb.AppendLine($"Email: {m.Email}");
        if (!string.IsNullOrWhiteSpace(m.Message))
        {
            sb.AppendLine();
            sb.AppendLine("Message:");
            sb.AppendLine(m.Message);
        }
        sb.AppendLine();
        sb.AppendLine($"Submitted: {m.CreatedAtUtc:yyyy-MM-dd HH:mm:ss} UTC");
        return sb.ToString();
    }
}
