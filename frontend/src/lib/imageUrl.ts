/**
 * Normalizes vehicle image URLs so the browser always requests them from the current origin.
 * This ensures /uploads/* and /api/v1/images/* go through the Next.js proxy instead of
 * hitting the backend URL directly (which can 404 or trigger HTTPS cert warnings).
 */
export function toSameOriginImageUrl(url: string | null | undefined): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.pathname + parsed.search;
  } catch {
    return trimmed;
  }
}
