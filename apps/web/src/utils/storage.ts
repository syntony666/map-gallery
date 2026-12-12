export const STORAGE_KEYS = {
  // Keep in sync with the inline bootstrap script in index.html.
  theme: "map-gallery:theme",
  adminToken: "map-gallery:adminToken",
  viewOnly: "map-gallery:viewOnly:v2",
} as const;

/** Reads a key; returns null when storage is unavailable or missing. */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Writes a key; silently drops the write when storage is unavailable. */
export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage unavailable; the value just won't persist.
  }
}
