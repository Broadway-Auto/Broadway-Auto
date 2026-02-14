using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.API.Contracts.Mapping
{
    public static class CreateVehicleRequestMappings
    {
        public static Transmission ToTransmission(this CreateVehicleRequest req)
            => Enum.Parse<Transmission>(req.Transmission, true);

        public static FuelType ToFuelType(this CreateVehicleRequest req)
            => Enum.Parse<FuelType>(req.FuelType, true);

        public static Transmission ToTransmission(this UpdateVehicleRequest req)
            => Enum.Parse<Transmission>(req.Transmission, true);

        public static FuelType ToFuelType(this UpdateVehicleRequest req)
            => Enum.Parse<FuelType>(req.FuelType, true);
    }
}
