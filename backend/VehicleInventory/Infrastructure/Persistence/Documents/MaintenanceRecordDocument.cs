namespace VehicleInventory.Infrastructure.Persistence.Documents
{
    public class MaintenanceRecordDocument
    {
        public DateTime Date { get; set; }
        public string Description { get; set; } = "";
        public int Mileage { get; set; }
    }
}
