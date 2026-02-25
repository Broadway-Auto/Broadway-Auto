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

        public static Drive ToDrive(this CreateVehicleRequest req)
            => ParseDrive(req.Drive);

        public static Transmission ToTransmission(this UpdateVehicleRequest req)
            => Enum.Parse<Transmission>(req.Transmission, true);

        public static FuelType ToFuelType(this UpdateVehicleRequest req)
            => Enum.Parse<FuelType>(req.FuelType, true);

        public static Drive ToDrive(this UpdateVehicleRequest req)
            => ParseDrive(req.Drive!);

        private static Drive ParseDrive(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return default;
            var normalized = value!.Trim().ToUpperInvariant();
            if (normalized == "4WD") return Drive._4WD;
            return Enum.Parse<Drive>(normalized, true);
        }
    }
}
