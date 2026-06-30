import { API_BASE } from "../config/api";
import { authHeaders, clearStoredTokenAndNotify, SESSION_EXPIRED_MESSAGE } from "./authApi";
import { DealershipSettingsDto } from "../models/DealershipSettings";

export const DEFAULT_DOCUMENTATION_FEE = 399;

export function parseDealershipSettingsResponse(data: unknown): DealershipSettingsDto {
  if (!data || typeof data !== "object") return getDefaultDealershipSettings();
  const raw = data as Record<string, unknown>;
  const fee = raw.documentationFee;
  return {
    documentationFee:
      typeof fee === "number" && Number.isFinite(fee) && fee >= 0
        ? fee
        : DEFAULT_DOCUMENTATION_FEE,
  };
}

export function getDefaultDealershipSettings(): DealershipSettingsDto {
  return { documentationFee: DEFAULT_DOCUMENTATION_FEE };
}

/** Public: no auth. */
export async function getDealershipSettings(): Promise<DealershipSettingsDto> {
  const res = await fetch(`${API_BASE}/site/dealership-settings`, { cache: "no-store" });
  if (!res.ok) {
    return getDefaultDealershipSettings();
  }
  const data = await res.json();
  return parseDealershipSettingsResponse(data);
}

export async function updateDealershipSettings(
  body: DealershipSettingsDto
): Promise<DealershipSettingsDto> {
  const res = await fetch(`${API_BASE}/site/dealership-settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ documentationFee: body.documentationFee }),
  });
  if (res.status === 401) {
    clearStoredTokenAndNotify();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to save dealership settings");
  }
  const data = await res.json();
  return parseDealershipSettingsResponse(data);
}
