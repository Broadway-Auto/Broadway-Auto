/**
 * Canonical option lists for vehicle fields — keep in sync with backend enums
 * (Transmission, FuelType, Drive, Title) and VehicleForm.
 */
export const TRANSMISSION_OPTIONS = ["Automatic", "Manual", "CVT", "SemiAutomatic", "DualClutch"] as const;

export const FUEL_OPTIONS = ["Gasoline", "Diesel", "Electric", "Hybrid", "Hydrogen"] as const;

/** Serialized as "4WD" from API (C# enum _4WD). */
export const DRIVE_OPTIONS = ["FWD", "RWD", "AWD", "4WD"] as const;

export const TITLE_OPTIONS = [
  "Clean",
  "Salvage",
  "Rebuilt",
  "Branded",
  "Flood",
  "Hail",
  "Lemon",
  "Junk",
  "Unknown",
] as const;

export type TransmissionOption = (typeof TRANSMISSION_OPTIONS)[number];
export type FuelOption = (typeof FUEL_OPTIONS)[number];
export type DriveOption = (typeof DRIVE_OPTIONS)[number];
export type TitleOption = (typeof TITLE_OPTIONS)[number];
