using System.ComponentModel.DataAnnotations;

namespace VehicleInventory.API.Contracts.Requests;

/// <summary>
/// Request body for submitting a contact inquiry about a vehicle.
/// </summary>
public class ContactInquiryRequest
{
    [Required]
    [MaxLength(100)]
    public string? VehicleId { get; set; }

    [Required]
    [MaxLength(500)]
    public string? VehicleTitle { get; set; }

    [MaxLength(200)]
    public string? Name { get; set; }

    [Required]
    [MaxLength(50)]
    public string? ContactMethod { get; set; }

    [MaxLength(20)]
    public string? Phone { get; set; }

    [MaxLength(320)]
    public string? Email { get; set; }

    [Required]
    [MaxLength(50)]
    public string? Timeframe { get; set; }

    [MaxLength(2000)]
    public string? Message { get; set; }
}
