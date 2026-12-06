import { useCallback, useState } from "react";
import { applyThemeMode, themeMode, type ThemeMode } from "../utils/theme";

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(themeMode);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      applyThemeMode(next);
      return next;
    });
  }, []);

  return { mode, toggleTheme };
}
