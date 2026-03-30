const KEY = "broadway-auto-visitor-id";

function randomUuid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  const s = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).slice(-4);
  return `${s()}${s()}-${s()}-${s()}-${s()}-${s()}${s()}${s()}`;
}

/** Stable anonymous id for save-count aggregation (stored in localStorage). */
export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = localStorage.getItem(KEY);
    if (id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return id;
    }
    id = randomUuid();
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return "";
  }
}
