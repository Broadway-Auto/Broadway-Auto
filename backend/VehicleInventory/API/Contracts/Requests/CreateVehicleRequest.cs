using System.ComponentModel.DataAnnotations;
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.API.Contracts.Requests
{
    /// <summary>
    /// Represents a request to create a new vehicle listing with specified details such as make, model, year, price,
    /// mileage, transmission, fuel type, and associated images.
    /// </summary>
    /// <remarks>
    /// This class is typically used as a data transfer object when submitting vehicle information
    /// for creation in an inventory or marketplace system. All properties are required and must be provided with valid
    /// values. The <see cref="Year"/> property must be within the range 1886 to 2100. Ensure that <see
    /// cref="ImageUrls"/> contains valid URLs to images representing the vehicle.
    /// </remarks>
    /// <comments>
    /// Input DTO - represents what the outside world is allowed to send --- INGRESS CONTRACT
    ///           - Validation-Focused - Often smaller than the domain model, containing only the fields necessary for the specific operation (e.g., creating a vehicle listing).
    ///           - It is NEVER Trusted Blindly. It should be validated and sanitized before being used in the application.
    ///           - this is the "shape" of the data we expect to receive when creating a new vehicle listing. 
    ///           - It includes **validation attributes** to ensure that the data is in the correct format and meets certain criteria before it is processed by the application.
    ///           - VALIDATION STAYS HERE (NOT IN DOMAIN). The domain model should not be responsible for validating the shape of the data we receive from the outside world. This separation of concerns allows us to keep our domain model clean and focused on business logic, while the input DTOs handle validation and data shaping for incoming requests.
    /// </comments> 
    public class CreateVehicleRequest
    {

        [Required]
        public string Make { get; set; } = default!;

        [Required]
        public string Model { get; set; } = default!;

        [Range(1886, 2100)]
        public int Year { get; set; }

        public decimal Price { get; set; }
        public int Mileage { get; set; }
        //public Transmission Transmission { get; set; }
        //public FuelType FuelType { get; set; }
        [Required] public string Transmission { get; set; } = default!;
        [Required] public string FuelType { get; set; } = default!;
        public string? Engine { get; set; }
        public string? Drive { get; set; }
        public string? VIN { get; set; }
        public string? Exterior { get; set; }
        public string? Interior { get; set; }
        public int Doors { get; set; }
        public int Seats { get; set; }
        public int MpgCity { get; set; }
        public int MpgHighway { get; set; }
        public int MpgCombined { get; set; }
        public int Horsepower { get; set; }
        public int Torque { get; set; }
        public int Cylinders { get; set; }
        public int StockNumber { get; set; }
        public string? Description { get; set; }
        public string? Comments { get; set; }
        public List<string>? Features { get; set; }
        public List<string> ImageUrls { get; set; } = [];

        public List<CreateMaintenanceRequest>? MaintenanceRecords { get; set; }
    }
}
