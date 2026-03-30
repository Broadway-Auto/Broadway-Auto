using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VehicleInventory.API;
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
        private readonly IAdminAuditService _audit;

        public VehiclesController(IVehicleService vehicleService, IAdminAuditService audit)
        {
            _vehicleService = vehicleService;
            _audit = audit;
        }

        private string Actor => User.Identity?.Name ?? "";

        [HttpGet]
        public async Task<IActionResult> GetVehicles(
            [FromQuery] string? make,
            [FromQuery] string? model,
            [FromQuery] int? year,
            [FromQuery] decimal? price,
            [FromQuery] int? mileage,
            [FromQuery] Transmission? transmission,
            [FromQuery] FuelType? fuelType,
            [FromQuery] Title? title,
            [FromQuery] string? engine,
            [FromQuery] Drive? drive,
            [FromQuery] string? vin,
            [FromQuery] string? exterior,
            [FromQuery] string? interior,
            [FromQuery] int? doors,
            [FromQuery] int? seats,
            [FromQuery] int? mpgCity,
            [FromQuery] int? mpgHighway,
            [FromQuery] int? mpgCombined,
            [FromQuery] int? horsepower,
            [FromQuery] int? torque,
            [FromQuery] int? cylinders,
            [FromQuery] int? stockNumber,
            [FromQuery] string? description,
            [FromQuery] string? comments,
            [FromQuery] bool includeArchived = false
            )
        {
            if (includeArchived && !User.IsInRole("Admin"))
                return Unauthorized(new { message = "Admin authentication is required to list archived vehicles." });

            var vehicles = await _vehicleService.SearchAsync(new VehicleSearchCriteria
            {
                IncludeArchived = includeArchived,
                Make = make,
                Model = model,
                Year = year,
                MinPrice = price.HasValue ? price.Value : null,
                MaxPrice = price.HasValue ? price.Value : null,
                MinMileage = mileage.HasValue ? mileage.Value : null,
                MaxMileage = mileage.HasValue ? mileage.Value : null,
                Transmission = transmission,
                FuelType = fuelType,
                Title = title,
                Engine = engine,
                Drive = drive,
                VIN = vin,
                Exterior = exterior,
                Interior = interior,
                Doors = doors,
                Seats = seats,
                MpgCity = mpgCity,
                MpgHighway = mpgHighway,
                MpgCombined = mpgCombined,
                Horsepower = horsepower,
                Torque = torque,
                Cylinders = cylinders,
                StockNumber = stockNumber,
                Description = description,
                Comments = comments

            });

            // Fully qualify the ToDto method to resolve ambiguity
            return Ok(vehicles.Select(v => VehicleMappings.ToDto(v)));
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetVehicleById(Guid id, [FromQuery] bool recordView = false)
        {
            var isAdmin = User.IsInRole("Admin");
            var shouldCount = recordView && !isAdmin;
            var vehicle = await _vehicleService.GetByIdAsync(id, shouldCount);

            // Fully qualify the ToDto method to resolve ambiguity
            return vehicle is null
                ? NotFound()
                : Ok(VehicleMappings.ToDto(vehicle));
        }

        /// <summary>Register or remove an anonymous visitor save (one row per visitor per vehicle). Returns updated saveCount.</summary>
        [HttpPost("{id:guid}/saved")]
        public async Task<IActionResult> RecordSaved(Guid id, [FromBody] RecordVehicleSaveRequest? body, CancellationToken cancellationToken)
        {
            if (User.IsInRole("Admin"))
            {
                var v = await _vehicleService.GetByIdAsync(id);
                return v is null ? NotFound() : Ok(new { saveCount = v.SaveCount });
            }

            var visitorId = body?.VisitorId?.Trim() ?? "";
            var result = await _vehicleService.RecordVisitorSaveAsync(id, visitorId, body?.Saved ?? false, cancellationToken);
            if (!result.Ok)
                return BadRequest(new { message = result.ErrorMessage ?? "Could not update save." });
            return Ok(new { saveCount = result.SaveCount });
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateVehicleAsync(CreateVehicleRequest request)
        {
            var vehicle = request.ToDomain();
            vehicle = await _vehicleService.CreateAsync(vehicle);
            _audit.Log(Actor, AuditActions.VehicleCreated, "Vehicle", vehicle.Id.ToString(),
                $"{vehicle.Year} {vehicle.Make} {vehicle.Model}".Trim());

            // Fully qualify the ToDto method to resolve ambiguity
            return CreatedAtAction(
                nameof(GetVehicleById),
                new { id = vehicle.Id },
                VehicleMappings.ToDto(vehicle));
        }

        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteVehicleAsync(Guid id)
        {
            var existing = await _vehicleService.GetByIdAsync(id);
            if (existing is null) return NotFound();
            var summary = $"{existing.Year} {existing.Make} {existing.Model}".Trim();
            if (!await _vehicleService.DeleteAsync(id)) return NotFound();
            _audit.Log(Actor, AuditActions.VehicleDeleted, "Vehicle", id.ToString(), summary);
            return NoContent();
        }

        [HttpPut("{id:guid}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateVehicleAsync(Guid id, UpdateVehicleRequest request)
        {
            var existingVehicle = await _vehicleService.GetByIdAsync(id);
            if (existingVehicle is null)
                return NotFound();
            var wasArchived = existingVehicle.IsArchived;
            existingVehicle.ApplyUpdates(request);
            var archivedNow = existingVehicle.IsArchived;
            var result = await _vehicleService.UpdateAsync(id, existingVehicle);
            if (result is null) return NotFound();

            var summary = $"{result.Year} {result.Make} {result.Model}".Trim();
            string action;
            if (!wasArchived && archivedNow)
                action = AuditActions.VehicleMarkedSold;
            else if (wasArchived && !archivedNow)
                action = AuditActions.VehicleRestored;
            else
                action = AuditActions.VehicleUpdated;
            _audit.Log(Actor, action, "Vehicle", id.ToString(), summary);

            return Ok(VehicleMappings.ToDto(result));
        }
    }
}