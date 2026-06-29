const STORAGE_KEY = "eco_utm_params";

const RECOGNIZED_UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

const MAX_VALUE_LENGTH = 256;

/**
 * Parses recognized UTM parameters from the given URLSearchParams,
 * truncates values to 256 characters, and merges them into sessionStorage.
 * Only overwrites keys present in the new URL; retains previously stored keys.
 * Ignores unrecognized utm_-prefixed keys.
 * Silently fails if sessionStorage is unavailable.
 */
export function captureUTMParams(searchParams: URLSearchParams): void {
  try {
    const newParams: Record<string, string> = {};

    for (const key of RECOGNIZED_UTM_KEYS) {
      const value = searchParams.get(key);
      if (value !== null) {
        newParams[key] = value.slice(0, MAX_VALUE_LENGTH);
      }
    }

    // Nothing to store if no recognized UTM params found
    if (Object.keys(newParams).length === 0) {
      return;
    }

    // Merge with existing stored params (retain keys not in new URL)
    const existing = getStoredUTMRaw();
    const merged = { ...existing, ...newParams };

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Silently handle sessionStorage unavailability (e.g., private browsing edge cases)
  }
}

/**
 * Retrieves stored UTM parameters from sessionStorage.
 * Returns only keys with non-empty values.
 * Returns null if no UTM data is stored or sessionStorage is unavailable.
 */
export function getStoredUTM(): Record<string, string> | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Record<string, string>;
    const result: Record<string, string> = {};

    for (const key of RECOGNIZED_UTM_KEYS) {
      const value = parsed[key];
      if (value && value.trim().length > 0) {
        result[key] = value;
      }
    }

    return Object.keys(result).length > 0 ? result : null;
  } catch {
    // Silently handle sessionStorage unavailability or JSON parse errors
    return null;
  }
}

/**
 * Internal helper to read raw stored UTM data for merge operations.
 */
function getStoredUTMRaw(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}
