import { API_BASE } from "../config/api";
import { VehicleDto } from "../models/Vehicle";
import { CreateVehicleRequest } from "../models/CreateVehicleRequest";


export async function getVehicles(): Promise<VehicleDto[]> {
    const response = await fetch(`${API_BASE}/vehicles`);

    if (!response.ok) {
        throw new Error("Failed to fetch vehicles");
    }

    return await response.json();
}

export async function getVehicle(id: string): Promise<VehicleDto> {
    const response = await fetch(`${API_BASE}/vehicles/${id}`);

    if (!response.ok) {
        throw new Error("Failed to fetch vehicle");
    }

    return await response.json();
}

export async function createVehicle(
  request: CreateVehicleRequest
): Promise<VehicleDto> {
  const response = await fetch(`${API_BASE}/vehicles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(request)
  });

  if (!response.ok) {
    throw new Error("Failed to create vehicle");
  }

  return await response.json();
}