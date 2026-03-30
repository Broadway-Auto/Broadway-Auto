namespace VehicleInventory.Application.Services;

public sealed record RecordVisitorSaveResult(bool Ok, int SaveCount, string? ErrorMessage);
