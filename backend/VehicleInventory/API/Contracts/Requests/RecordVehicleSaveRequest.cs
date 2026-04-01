using System.Text.Json.Serialization;

namespace VehicleInventory.API.Contracts.Requests;

public class RecordVehicleSaveRequest
{
    [JsonPropertyName("visitorId")]
    public string? VisitorId { get; set; }

    [JsonPropertyName("saved")]
    public bool Saved { get; set; }
}
