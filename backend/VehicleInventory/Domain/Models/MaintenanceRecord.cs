namespace VehicleInventory.Domain.Models
{
    public class MaintenanceRecord
    {
        public DateTime Date { get; set; }
        public string Description { get; set; } = "";
        public int Mileage { get; set; }
    }
}
