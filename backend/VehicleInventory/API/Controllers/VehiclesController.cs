using Microsoft.AspNetCore.Mvc;
using System.Reflection;
using System.Threading.Tasks;
using VehicleInventory.API.Contracts.Mapping;
using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.API.Contracts.Responses;
using VehicleInventory.Application.Services;
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.API.Controllers
{
    [ApiController]
    [ApiVersion("1.0")]
    [Route("api/v{version:apiVersion}/vehicles")]
    public class VehiclesController : ControllerBase
    {
        private readonly IVehicleService _vehicleService;

        public VehiclesController(IVehicleService vehicleService)
        {
            _vehicleService = vehicleService;
        }

        [HttpGet]
        public async Task<IActionResult> GetVehicles(
            [FromQuery] string? make,
            [FromQuery] string? model,
            [FromQuery] int? year,
            [FromQuery] decimal? price,
            [FromQuery] int? mileage,
            [FromQuery] Transmission? transmission,
            [FromQuery] FuelType? fuelType)
        {
            var vehicles = await _vehicleService.SearchAsync(new VehicleSearchCriteria
            {
                Make = make,
                Model = model,
                Year = year,
                MinPrice = price.HasValue ? price.Value : null,
                MaxPrice = price.HasValue ? price.Value : null,
                MinMileage = mileage.HasValue ? mileage.Value : null,
                MaxMileage = mileage.HasValue ? mileage.Value : null,
                Transmission = transmission,
                FuelType = fuelType
            });

            // Fully qualify the ToDto method to resolve ambiguity
            return Ok(vehicles.Select(v => VehicleMappings.ToDto(v)));
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetVehicleById(Guid id)
        {
            var vehicle = await _vehicleService.GetByIdAsync(id);

            // Fully qualify the ToDto method to resolve ambiguity
            return vehicle is null
                ? NotFound()
                : Ok(VehicleMappings.ToDto(vehicle));
        }

        [HttpPost]
        public async Task<IActionResult> CreateVehicleAsync(CreateVehicleRequest request)
        {
            var vehicle = await _vehicleService.CreateAsync(
                request.Make,
                request.Model,
                request.Year,
                request.Price,
                request.Mileage,
                request.ParseTransmission(),
                request.ParseFuelType(),
                request.ImageUrls,
                request.MaintenanceRecords?.Select(m => m.ToDomain()).ToList() ?? []
            );

            // Fully qualify the ToDto method to resolve ambiguity
            return CreatedAtAction(
                nameof(GetVehicleById),
                new { id = vehicle.Id },
                VehicleMappings.ToDto(vehicle));
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteVehicleAsync(Guid id) => await _vehicleService.DeleteAsync(id) ? NoContent() : NotFound();

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateVehicleAsync(Guid id, UpdateVehicleRequest request)
        {
            var existingVehicle = await _vehicleService.GetByIdAsync(id);
            if (existingVehicle is null)
                return NotFound();
            existingVehicle.ApplyUpdates(request);
            var result = await _vehicleService.UpdateAsync(id, existingVehicle);
            return result is null ? NotFound() : Ok(VehicleMappings.ToDto(result));
        }
    }
}