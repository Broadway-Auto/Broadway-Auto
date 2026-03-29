import { API_BASE } from "../config/api";
import { authHeaders, clearStoredTokenAndNotify, SESSION_EXPIRED_MESSAGE } from "./authApi";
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

export async function getVehicles(includeArchived = false): Promise<VehicleDto[]> {
  try {
    const params = new URLSearchParams();
    if (includeArchived) params.set("includeArchived", "true");
    const qs = params.toString();
    const url = qs ? `${API_BASE}/vehicles?${qs}` : `${API_BASE}/vehicles`;
    const headers: Record<string, string> = includeArchived ? { ...authHeaders() } : {};
    const res = await fetch(url, { cache: "no-store", headers });
    if (res.status === 401 && includeArchived) {
      clearStoredTokenAndNotify();
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }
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

const VEHICLE_CACHE_MAX = 30;
const vehicleCache = new Map<string, { data: VehicleDto; at: number }>();
const inFlight = new Map<string, Promise<VehicleDto>>();

function pruneVehicleCache(): void {
  if (vehicleCache.size <= VEHICLE_CACHE_MAX) return;
  const entries = [...vehicleCache.entries()].sort((a, b) => a[1].at - b[1].at);
  const toDelete = entries.length - VEHICLE_CACHE_MAX;
  for (let i = 0; i < toDelete; i++) vehicleCache.delete(entries[i][0]);
}

/** Invalidate cached vehicle (call after update/delete so next view is fresh). */
export function invalidateVehicleCache(id: string): void {
  vehicleCache.delete(id);
}

export async function getVehicle(id: string): Promise<VehicleDto> {
  const cached = vehicleCache.get(id);
  if (cached) return cached.data;

  let promise = inFlight.get(id);
  if (promise) return promise;

  promise = (async () => {
    try {
      const response = await fetch(`${API_BASE}/vehicles/${id}`);
      if (!response.ok) throw new Error("Failed to fetch vehicle");
      const data = (await response.json()) as VehicleDto;
      vehicleCache.set(id, { data, at: Date.now() });
      pruneVehicleCache();
      return data;
    } finally {
      inFlight.delete(id);
    }
  })();
  inFlight.set(id, promise);
  return promise;
}

/** Prefetch vehicle into cache so the detail page loads instantly on click. */
export function prefetchVehicle(id: string): void {
  getVehicle(id).catch(() => {});
}

/** Upload a single image file; returns the URL for use in Vehicle.ImageUrls. */
async function uploadOne(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("files", file);
  const res = await fetch(`${API_BASE}/upload/images`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  await ensureOk(res, "Failed to upload images");
  const data = (await res.json()) as { urls: string[] };
  const urls = data.urls ?? [];
  if (urls.length === 0) throw new Error("No URL returned for upload");
  return urls[0];
}

export type UploadProgressCallback = (current: number, total: number) => void;

/**
 * Upload vehicle images; returns URLs to add to ImageUrls.
 * When multiple images are selected, they are queued and uploaded one at a time for reliability.
 * Optionally report per-file progress via onProgress(current, total) e.g. (1, 5), (2, 5)...
 */
export async function uploadVehicleImages(
  files: File[],
  onProgress?: UploadProgressCallback
): Promise<string[]> {
  if (files.length === 0) return [];

  const total = files.length;
  const urls: string[] = [];
  for (let i = 0; i < files.length; i++) {
    onProgress?.(i + 1, total);
    const url = await uploadOne(files[i]);
    urls.push(url);
  }
  return urls;
}

export async function createVehicle(
  request: CreateVehicleRequest
): Promise<VehicleDto> {
  try {
    const response = await fetch(`${API_BASE}/vehicles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(request),
    });
    if (response.status === 401) {
      clearStoredTokenAndNotify();
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }
    if (!response.ok) {
      let message = "Failed to create vehicle";
      try {
        const text = await response.text();
        if (text) {
          try {
            const body = JSON.parse(text) as { Message?: string; message?: string };
            const msg = body.Message ?? body.message;
            if (msg && typeof msg === "string") message = msg;
          } catch {
            message = `${message}: ${text}`;
          }
        }
      } catch {
        // ignore
      }
      throw new Error(message);
    }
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

export async function updateVehicle(id: string, request: CreateVehicleRequest): Promise<VehicleDto> {
  const response = await fetch(`${API_BASE}/vehicles/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(request),
  });
  if (response.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (response.status === 404) throw new Error("Vehicle not found");
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Failed to update vehicle");
  }
  invalidateVehicleCache(id);
  return response.json();
}

export async function deleteVehicle(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/vehicles/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (response.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (response.status === 404) throw new Error("Vehicle not found");
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Failed to delete vehicle");
  }
  invalidateVehicleCache(id);
}
