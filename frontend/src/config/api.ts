// Use same-origin /api/v1 so Next.js rewrites proxy to the backend (avoids CORS and "Failed to fetch").
// Backend is proxied from next.config.ts; set NEXT_PUBLIC_API_BASE_URL if it runs on a different URL.
export const API_BASE = "/api/v1";
