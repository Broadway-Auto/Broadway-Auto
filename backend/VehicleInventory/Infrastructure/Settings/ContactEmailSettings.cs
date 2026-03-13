namespace VehicleInventory.Infrastructure.Settings;

/// <summary>
/// SMTP settings for sending contact-inquiry notification emails.
/// When Enabled is false or SMTP is not configured, notifications are skipped (inquiry is still saved).
/// </summary>
public class ContactEmailSettings
{
    public const string SectionName = "ContactEmail";

    /// <summary>If false, no email is sent (inquiry still saved to DB).</summary>
    public bool Enabled { get; set; }

    public string SmtpHost { get; set; } = "";
    public int SmtpPort { get; set; } = 587;
    /// <summary>Use SSL/TLS (e.g. true for port 465).</summary>
    public bool UseSsl { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }

    /// <summary>From address (e.g. noreply@yoursite.com).</summary>
    public string FromAddress { get; set; } = "";
    /// <summary>From display name.</summary>
    public string FromName { get; set; } = "Broadway Auto";

    /// <summary>Comma-separated addresses to receive inquiry notifications.</summary>
    public string ToAddresses { get; set; } = "";
}
