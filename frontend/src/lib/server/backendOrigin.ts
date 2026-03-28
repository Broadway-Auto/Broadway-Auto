import { getCloudflareContext } from "@opennextjs/cloudflare";

const DEFAULT = "http://127.0.0.1:5216";

/**
 * Backend base URL for API proxy and /uploads rewrite.
 * Prefer Worker/Pages **Variables** `BACKEND_ORIGIN` (e.g. https://api.example.com).
 * Reads `env` via OpenNext when `process.env` is not populated (older compat dates).
 */
export function getBackendOrigin(): string {
  let raw = process.env.BACKEND_ORIGIN?.trim();
  if (!raw) {
    try {
      const env = getCloudflareContext().env as { BACKEND_ORIGIN?: string };
      raw = env.BACKEND_ORIGIN?.trim();
    } catch {
      /* next dev / build without CF context */
    }
  }
  const base = (raw || DEFAULT).replace(/\/+$/, "");
  return base;
}
