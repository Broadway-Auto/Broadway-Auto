namespace VehicleInventory.API.Contracts.Responses;

public record AboutSiteDto
{
    public string Tagline { get; init; } = "";
    public IReadOnlyList<string> IntroParagraphs { get; init; } = [];
    public string GoogleLinkLead { get; init; } = "Find us on Google";
    public string GoogleLinkTail { get; init; } = " for directions, hours, and more.";
}
