namespace VehicleInventory.API.Contracts.Requests;

public class RecordVehicleSaveRequest
{
    public string? VisitorId { get; set; }

    public bool Saved { get; set; }
}
