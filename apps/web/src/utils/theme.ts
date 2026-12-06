export type ThemeMode = "light" | "dark";

// Keep in sync with the inline bootstrap script in index.html.
const STORAGE_KEY = "map-gallery:theme";

export function themeMode(): ThemeMode {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyThemeMode(mode: ThemeMode) {
  localStorage.setItem(STORAGE_KEY, mode);
  document.documentElement.dataset.mode = mode;
  // The map page paints body for iOS chrome; re-read the sea var so a
  // mid-session toggle doesn't leave a stale tint behind.
  if (document.body.style.backgroundColor) {
    const sea = getComputedStyle(document.documentElement)
      .getPropertyValue("--map-sea")
      .trim();
    if (sea) {
      document.body.style.backgroundColor = sea;
    }
  }
}
