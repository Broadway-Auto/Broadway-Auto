namespace VehicleInventory.API.Contracts.Responses
{
    public record MaintenanceRecordDto
    {
        public DateTime Date { get; set; }
        public string Description { get; set; } = "";
        public int Mileage { get; set; }
    }
}
