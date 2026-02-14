namespace VehicleInventory.API.Contracts.Requests
{
    public class UpdateMaintenanceRequest
    {
        public DateTime Date { get; set; }
        public string Description { get; set; } = null!;
        public int Mileage { get; set; }
    }
}
