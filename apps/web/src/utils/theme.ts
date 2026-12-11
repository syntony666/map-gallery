import { readStorage, STORAGE_KEYS, writeStorage } from "./storage";

export type ThemeMode = "light" | "dark";

export function themeMode(): ThemeMode {
  const stored = readStorage(STORAGE_KEYS.theme);
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Paints body's inline background with the sea var for iOS chrome. */
export function paintBodySea() {
  const sea = getComputedStyle(document.documentElement)
    .getPropertyValue("--map-sea")
    .trim();
  document.body.style.backgroundColor = sea || "#9ecdda";
}

export function applyThemeMode(mode: ThemeMode) {
  writeStorage(STORAGE_KEYS.theme, mode);
  document.documentElement.dataset.mode = mode;
  // The map page paints body for iOS chrome; re-read the sea var so a
  // mid-session toggle doesn't leave a stale tint behind.
  if (document.body.style.backgroundColor) {
    paintBodySea();
  }
}
