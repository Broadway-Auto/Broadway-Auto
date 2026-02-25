import { API_BASE } from "../config/api";
import { VehicleDto } from "../models/Vehicle";
import { CreateVehicleRequest } from "../models/CreateVehicleRequest";

async function ensureOk(res: Response, fallbackMessage: string): Promise<void> {
  if (res.ok) return;
  let detail = fallbackMessage;
  try {
    const text = await res.text();
    if (text) detail = `${fallbackMessage}: ${text}`;
  } catch {
    detail = `${fallbackMessage} (status ${res.status})`;
  }
  throw new Error(detail);
}

export async function getVehicles(): Promise<VehicleDto[]> {
  try {
    const res = await fetch(`${API_BASE}/vehicles`, { cache: "no-store" });
    await ensureOk(res, "Failed to fetch vehicles");
    return res.json();
  } catch (e) {
    if (e instanceof TypeError && e.message === "Failed to fetch") {
      throw new Error(
        "Cannot reach the API. Start the backend (e.g. run dotnet run in backend/VehicleInventory) and ensure NEXT_PUBLIC_API_BASE_URL / proxy is correct."
      );
    }
    throw e;
  }
}

export async function getVehicle(id: string): Promise<VehicleDto> {
  const response = await fetch(`${API_BASE}/vehicles/${id}`);
  if (!response.ok) throw new Error("Failed to fetch vehicle");
  return response.json();
}

export async function createVehicle(
  request: CreateVehicleRequest
): Promise<VehicleDto> {
  try {
    const response = await fetch(`${API_BASE}/vehicles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    await ensureOk(response, "Failed to create vehicle");
    return response.json();
  } catch (e) {
    if (e instanceof TypeError && e.message === "Failed to fetch") {
      throw new Error(
        "Cannot reach the API. Start the backend (dotnet run in backend/VehicleInventory) and ensure the dev server was restarted after proxy config."
      );
    }
    throw e;
  }
}
