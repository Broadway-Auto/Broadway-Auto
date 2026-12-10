using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VehicleInventory.API;
using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.API.Contracts.Responses;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence.Documents;
using VehicleInventory.Infrastructure.Repositories;

namespace VehicleInventory.API.Controllers;

[ApiController]
[Asp.Versioning.ApiVersionAttribute("1.0")]
[Route("api/v{version:apiVersion}/site")]
public class SiteController : ControllerBase
{
    private const decimal DefaultDocumentationFee = 399m;

    private readonly IAboutSiteRepository _about;
    private readonly IDealershipSettingsRepository _dealership;
    private readonly IHostEnvironment _environment;
    private readonly IAdminAuditService _audit;

    public SiteController(
        IAboutSiteRepository about,
        IDealershipSettingsRepository dealership,
        IHostEnvironment environment,
        IAdminAuditService audit)
    {
        _about = about;
        _dealership = dealership;
        _environment = environment;
        _audit = audit;
    }

    private string Actor => User.Identity?.Name ?? "";

    private static AboutSiteDto DefaultDto() => new()
    {
        Tagline = "Learn more about Broadway Auto.",
        IntroParagraphs =
        [
            "Broadway Auto is your trusted source for quality pre-owned vehicles. We focus on transparent pricing, thorough inspections, and a straightforward buying experience.",
            "Browse our inventory, save your favorites, and reach out when you're ready to find your next ride."
        ],
        GoogleLinkLead = "Find us on Google",
        GoogleLinkTail = " for directions, hours, and more."
    };

    [HttpGet("about")]
    public async Task<IActionResult> GetAbout(CancellationToken cancellationToken)
    {
        var doc = await _about.GetAsync(_environment.EnvironmentName, cancellationToken);
        if (doc is null)
            return Ok(DefaultDto());

        return Ok(new AboutSiteDto
        {
            Tagline = doc.Tagline,
            IntroParagraphs = doc.IntroParagraphs ?? [],
            GoogleLinkLead = string.IsNullOrWhiteSpace(doc.GoogleLinkLead) ? DefaultDto().GoogleLinkLead : doc.GoogleLinkLead,
            GoogleLinkTail = string.IsNullOrWhiteSpace(doc.GoogleLinkTail) ? DefaultDto().GoogleLinkTail : doc.GoogleLinkTail
        });
    }

    [HttpPut("about")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> PutAbout([FromBody] UpdateAboutSiteRequest request, CancellationToken cancellationToken)
    {
        var paragraphs = (request.IntroParagraphs ?? [])
            .Select(p => p?.Trim() ?? "")
            .Where(p => p.Length > 0)
            .ToList();
        if (paragraphs.Count == 0)
            return BadRequest(new { message = "At least one intro paragraph is required." });

        var doc = new AboutSiteDocument
        {
            Tagline = request.Tagline.Trim(),
            IntroParagraphs = paragraphs,
            GoogleLinkLead = string.IsNullOrWhiteSpace(request.GoogleLinkLead)
                ? DefaultDto().GoogleLinkLead
                : request.GoogleLinkLead.Trim(),
            GoogleLinkTail = string.IsNullOrWhiteSpace(request.GoogleLinkTail)
                ? DefaultDto().GoogleLinkTail
                : request.GoogleLinkTail.Trim()
        };

        await _about.UpsertAsync(doc, cancellationToken);
        _audit.Log(Actor, AuditActions.AboutSiteUpdated, "AboutSite", _environment.EnvironmentName, doc.Tagline);

        return Ok(new AboutSiteDto
        {
            Tagline = doc.Tagline,
            IntroParagraphs = doc.IntroParagraphs,
            GoogleLinkLead = doc.GoogleLinkLead,
            GoogleLinkTail = doc.GoogleLinkTail
        });
    }

    private static DealershipSettingsDto DefaultDealershipDto() => new()
    {
        DocumentationFee = DefaultDocumentationFee
    };

    [HttpGet("dealership-settings")]
    public async Task<IActionResult> GetDealershipSettings(CancellationToken cancellationToken)
    {
        var doc = await _dealership.GetAsync(_environment.EnvironmentName, cancellationToken);
        if (doc is null)
            return Ok(DefaultDealershipDto());

        return Ok(new DealershipSettingsDto
        {
            DocumentationFee = doc.DocumentationFee
        });
    }

    [HttpPut("dealership-settings")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> PutDealershipSettings(
        [FromBody] UpdateDealershipSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var doc = new DealershipSettingsDocument
        {
            DocumentationFee = request.DocumentationFee
        };

        await _dealership.UpsertAsync(doc, cancellationToken);
        _audit.Log(
            Actor,
            AuditActions.DealershipSettingsUpdated,
            "DealershipSettings",
            _environment.EnvironmentName,
            $"DocumentationFee={doc.DocumentationFee:C0}");

        return Ok(new DealershipSettingsDto
        {
            DocumentationFee = doc.DocumentationFee
        });
    }
}
