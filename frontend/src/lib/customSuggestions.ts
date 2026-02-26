/**
 * Persist and load user-entered free-text values for Make, Model (per make), and Year
 * so they appear as suggestions in the future.
 */

const KEY_MAKES = "broadway-auto-custom-makes";
const KEY_MODELS = "broadway-auto-custom-models";
const KEY_YEARS = "broadway-auto-custom-years";

function safeParse<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSet(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function getCustomMakes(): string[] {
  return safeParse(KEY_MAKES, []);
}

export function addCustomMake(make: string): void {
  const trimmed = make.trim();
  if (!trimmed) return;
  const list = getCustomMakes();
  if (list.some((m) => m.toLowerCase() === trimmed.toLowerCase())) return;
  list.push(trimmed);
  safeSet(KEY_MAKES, list);
}

export function getCustomModels(make: string): string[] {
  const key = make.trim();
  if (!key) return [];
  const map = getAllCustomModels();
  return map[key] ?? [];
}

export function getAllCustomModels(): Record<string, string[]> {
  return safeParse<Record<string, string[]>>(KEY_MODELS, {});
}

export function addCustomModel(make: string, model: string): void {
  const makeKey = make.trim();
  const modelTrimmed = model.trim();
  if (!makeKey || !modelTrimmed) return;
  const map = safeParse<Record<string, string[]>>(KEY_MODELS, {});
  const list = map[makeKey] ?? [];
  if (list.some((m) => m.toLowerCase() === modelTrimmed.toLowerCase())) return;
  list.push(modelTrimmed);
  map[makeKey] = list;
  safeSet(KEY_MODELS, map);
}

export function getCustomYears(): number[] {
  return safeParse(KEY_YEARS, []);
}

export function addCustomYear(year: number): void {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) return;
  const list = getCustomYears();
  if (list.includes(year)) return;
  list.push(year);
  list.sort((a, b) => b - a);
  safeSet(KEY_YEARS, list);
}
