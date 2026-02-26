using System.Runtime.CompilerServices;
using VehicleInventory.API.Contracts.Requests;
using VehicleInventory.Domain.Models.Enums;

namespace VehicleInventory.API.Contracts.Mapping
{
    public static class CreateVehicleRequestMappings
    {
        #region ParseTransmission for VehicleRequest
        public static Transmission ToTransmission(this CreateVehicleRequest req)
            => ParseTransmission(req.Transmission);

        public static Transmission ToTransmission(this UpdateVehicleRequest req)
            => ParseTransmission(req.Transmission);

        public static Transmission ParseTransmission(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return default;
            var normalized = value!.Trim().ToUpperInvariant();
            if (normalized == "AUTOMATIC") return Transmission.Automatic;
            if (normalized == "MANUAL") return Transmission.Manual;
            if (normalized == "CVT") return Transmission.CVT;
            if (normalized == "DUAL_CLUTCH") return Transmission.DualClutch;
            if (normalized == "SEMI_AUTOMATIC") return Transmission.SemiAutomatic;
            return Enum.Parse<Transmission>(normalized, true);
        }
        #endregion

        #region ParseFuelType for VehicleRequest
        public static FuelType ToFuelType(this CreateVehicleRequest req)
            => ParseFuelType(req.FuelType);

        public static FuelType ToFuelType(this UpdateVehicleRequest req)
            => ParseFuelType(req.FuelType);

        public static FuelType ParseFuelType (string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return default;
            var normalized = value!.Trim().ToUpperInvariant();
            if (normalized == "GASOLINE") return FuelType.Gasoline;
            if (normalized == "DIESEL") return FuelType.Diesel;
            if (normalized == "ELECTRIC") return FuelType.Electric;
            if (normalized == "HYBRID") return FuelType.Hybrid;
            if (normalized == "HYDROGEN") return FuelType.Hydrogen;
            return Enum.Parse<FuelType>(normalized, true);
        }
        #endregion

        #region ParseTitle for VehicleRequest
        public static Title ToTitle(this CreateVehicleRequest req)
            => ParseTitle(req.Title);

        public static Title ToTitle(this UpdateVehicleRequest req)
            => ParseTitle(req.Title);

        public static Title ParseTitle(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return default;
            var normalized = value!.Trim().ToUpperInvariant();
            if (normalized == "CLEAN") return Title.Clean;
            if (normalized == "SALVAGE") return Title.Salvage;
            if (normalized == "REBUILT") return Title.Rebuilt;
            if (normalized == "BRANDED") return Title.Branded;
            if (normalized == "FLOOD") return Title.Flood;
            if (normalized == "HAIL") return Title.Hail;
            if (normalized == "LEMON") return Title.Lemon;
            return Enum.Parse<Title>(normalized, true);
        }
        #endregion

        #region ParseDrive for VehicleRequest
        public static Drive ToDrive(this CreateVehicleRequest req)
            => ParseDrive(req.Drive);

        public static Drive ToDrive(this UpdateVehicleRequest req)
            => ParseDrive(req.Drive);

        private static Drive ParseDrive(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return default;
            var normalized = value!.Trim().ToUpperInvariant();
            if (normalized == "4WD") return Drive._4WD;
            if (normalized == "AWD") return Drive.AWD;
            if (normalized == "FWD") return Drive.FWD;
            if (normalized == "RWD") return Drive.RWD;
            return Enum.Parse<Drive>(normalized, true);
        }
        #endregion
    }
}
