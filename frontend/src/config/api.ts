// When NEXT_PUBLIC_API_BASE_URL is set (e.g. http://localhost:5216), the app calls the backend
// directly. The browser then sends the Authorization header and auth-required calls work.
// When unset, requests go to same-origin /api/v1 (Next.js proxy); the proxy may not forward
// the Authorization header, which can cause 401 on edit/delete.
const origin = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "");
export const API_BASE = origin ? `${origin}/api/v1` : "/api/v1";
