import { API_BASE } from "../config/api";
import { VehicleDto, Vehicle } from "../models/Vehicle";
import { CreateVehicleRequest } from "../models/CreateVehicleRequest";


export async function getVehiclesDto(): Promise<VehicleDto[]> {
    const response = await fetch(`${API_BASE}/vehicles`);

    if (!response.ok) {
        throw new Error("Failed to fetch vehicles");  
    }

    return await response.json();
}

export async function getVehicles(): Promise<Vehicle[]> {
  const res = await fetch(`${API_BASE}/vehicles`, { cache: "no-store" });

  if (!res.ok) throw new Error("Failed to fetch vehicles");

  return res.json();
}


export async function getVehicle(id: string): Promise<VehicleDto> {
    const response = await fetch(`${API_BASE}/vehicles/${id}`);

    if (!response.ok) {
        throw new Error("Failed to fetch vehicle");
    }

    return await response.json();
}

export async function createVehicleDto(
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

export async function createVehicle(req: CreateVehicleRequest): Promise<Vehicle> {
  const res = await fetch(`${API_BASE}/vehicles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });

  if (!res.ok) throw new Error("Failed to create vehicle");

  return await res.json();
}