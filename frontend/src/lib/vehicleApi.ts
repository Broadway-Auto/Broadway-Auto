import { API_BASE } from "../config/api";
import { authHeaders, clearStoredTokenAndNotify, SESSION_EXPIRED_MESSAGE } from "./authApi";
import { VehicleDto } from "../models/Vehicle";
import { CreateVehicleRequest } from "../models/CreateVehicleRequest";

/** Dispatched when POST /vehicles/{id}/saved succeeds so lists can patch saveCount. */
export const VEHICLE_SAVE_COUNT_EVENT = "broadway-auto-vehicle-save-count";

export type VehicleSaveCountDetail = { vehicleId: string; saveCount: number };

/** Dispatched after GET /vehicles/{id}?recordView=true so lists can patch viewCount. */
export const VEHICLE_VIEW_COUNT_EVENT = "broadway-auto-vehicle-view-count";

export type VehicleViewCountDetail = { vehicleId: string; viewCount: number };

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

function vehicleCacheKey(id: string, recordView: boolean): string {
  return `${id}\0${recordView ? "1" : "0"}`;
}

function pruneVehicleCache(): void {
  if (vehicleCache.size <= VEHICLE_CACHE_MAX) return;
  const entries = [...vehicleCache.entries()].sort((a, b) => a[1].at - b[1].at);
  const toDelete = entries.length - VEHICLE_CACHE_MAX;
  for (let i = 0; i < toDelete; i++) vehicleCache.delete(entries[i][0]);
}

/** Invalidate cached vehicle (call after update/delete so next view is fresh). */
export function invalidateVehicleCache(id: string): void {
  vehicleCache.delete(vehicleCacheKey(id, false));
  vehicleCache.delete(vehicleCacheKey(id, true));
}

/**
 * Vehicle ids we already sent recordView=true for in this browser document (SPA navigations keep it;
 * full reload or a new tab clears it). Prevents one visitor from inflating counts by reopening the same listing.
 */
const viewCountRecordedThisDocument = new Set<string>();

/** True if we have not yet successfully incremented the server view count for this id in this page session. */
export function shouldRequestServerViewIncrement(id: string): boolean {
  return !viewCountRecordedThisDocument.has(id);
}

/** Avoid double-counting when the detail effect runs twice in quick succession (e.g. React Strict Mode). */
const lastVehicleViewRecordedAt = new Map<string, number>();
const VEHICLE_VIEW_RECORD_DEBOUNCE_MS = 500;

/**
 * Call from the vehicle detail page before getVehicle. Returns whether to pass recordView: true.
 * If false, stale cache entries for this id are cleared so a plain GET still returns a fresh viewCount.
 */
export function shouldSendVehicleViewIncrement(id: string): boolean {
  const now = Date.now();
  const prev = lastVehicleViewRecordedAt.get(id) ?? 0;
  if (prev > 0 && now - prev < VEHICLE_VIEW_RECORD_DEBOUNCE_MS) {
    invalidateVehicleCache(id);
    return false;
  }
  lastVehicleViewRecordedAt.set(id, now);
  return true;
}

export type GetVehicleOptions = { recordView?: boolean };

export async function getVehicle(id: string, options?: GetVehicleOptions): Promise<VehicleDto> {
  const recordView = options?.recordView === true;
  const key = vehicleCacheKey(id, recordView);
  const cached = vehicleCache.get(key);
  if (cached) return cached.data;

  let promise = inFlight.get(key);
  if (promise) return promise;

  promise = (async () => {
    try {
      const qs = recordView ? "?recordView=true" : "";
      // Omit admin JWT for view counting so the API does not treat the session as Admin
      // (GetVehicleById skips increments when User.IsInRole("Admin")).
      const response = await fetch(`${API_BASE}/vehicles/${id}${qs}`, {
        cache: "no-store",
        headers: recordView ? {} : { ...authHeaders() },
      });
      if (!response.ok) throw new Error("Failed to fetch vehicle");
      const data = (await response.json()) as VehicleDto;
      vehicleCache.set(key, { data, at: Date.now() });
      if (recordView) {
        vehicleCache.delete(vehicleCacheKey(id, false));
        viewCountRecordedThisDocument.add(id);
      }
      pruneVehicleCache();
      if (recordView && typeof window !== "undefined") {
        const vc = data.viewCount;
        if (typeof vc === "number") {
          window.dispatchEvent(
            new CustomEvent(VEHICLE_VIEW_COUNT_EVENT, {
              detail: { vehicleId: id, viewCount: vc } satisfies VehicleViewCountDetail,
            })
          );
        }
      }
      return data;
    } finally {
      inFlight.delete(key);
    }
  })();
  inFlight.set(key, promise);
  return promise;
}

/** Register or remove this browser's save for analytics (distinct visitors per vehicle). */
export async function recordVehicleSave(vehicleId: string, visitorId: string, saved: boolean): Promise<number> {
  // Anonymous visitor saves only; omit JWT so RecordSaved is not short-circuited for admins.
  const res = await fetch(`${API_BASE}/vehicles/${vehicleId}/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitorId, saved }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Save sync failed (${res.status})`);
  }
  const data = (await res.json()) as { saveCount?: number };
  const saveCount = typeof data.saveCount === "number" ? data.saveCount : 0;
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(VEHICLE_SAVE_COUNT_EVENT, { detail: { vehicleId, saveCount } satisfies VehicleSaveCountDetail })
    );
  }
  return saveCount;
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
