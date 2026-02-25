using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.API.Contracts.Mapping
{
    public static class CreateVehicleMappings
    {
        public static Transmission ParseTransmission(this CreateVehicleRequest req)
            => string.IsNullOrWhiteSpace(req.Transmission) ? default : Enum.Parse<Transmission>(req.Transmission!.Trim(), true);

        public static FuelType ParseFuelType(this CreateVehicleRequest req)
            => string.IsNullOrWhiteSpace(req.FuelType) ? default : Enum.Parse<FuelType>(req.FuelType!.Trim(), true);

        public static Transmission? ParseTransmission(this UpdateVehicleRequest req)
            => string.IsNullOrWhiteSpace(req.Transmission) ? null : Enum.Parse<Transmission>(req.Transmission!, true);

        public static FuelType? ParseFuelType(this UpdateVehicleRequest req)
            => string.IsNullOrWhiteSpace(req.FuelType) ? null : Enum.Parse<FuelType>(req.FuelType!, true);
    }
}
