using System.ComponentModel.DataAnnotations;

namespace VehicleInventory.API.Contracts.Requests;

public class UpdateAboutSiteRequest
{
    [Required]
    [MaxLength(500)]
    public string Tagline { get; set; } = "";

    [Required]
    [MinLength(1)]
    public List<string> IntroParagraphs { get; set; } = [];

    [MaxLength(200)]
    public string? GoogleLinkLead { get; set; }

    [MaxLength(500)]
    public string? GoogleLinkTail { get; set; }
}
