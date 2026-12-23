const DEFAULT_MAX_AGE_MS = 10 * 60_000;
const DEFAULT_MAX_BYTES = 768 * 1024;

export function readSessionSnapshot(
  key,
  { maxAgeMs = DEFAULT_MAX_AGE_MS, maxBytes = DEFAULT_MAX_BYTES, validate } = {},
) {
  if (!key || typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw || raw.length > maxBytes) return null;
    const parsed = JSON.parse(raw);
    if (!Number.isFinite(parsed?.at) || Date.now() - parsed.at > maxAgeMs) return null;
    if (typeof validate === "function" && !validate(parsed.data)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeSessionSnapshot(
  key,
  data,
  { maxBytes = DEFAULT_MAX_BYTES } = {},
) {
  if (!key || typeof sessionStorage === "undefined" || data == null) return false;
  try {
    const serialized = JSON.stringify({ at: Date.now(), data });
    if (serialized.length > maxBytes) return false;
    sessionStorage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}
