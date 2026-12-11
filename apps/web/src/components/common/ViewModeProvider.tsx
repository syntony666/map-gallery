import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ViewModeContext } from "../../hooks/useViewMode";
import { readStorage, STORAGE_KEYS, writeStorage } from "../../utils/storage";

function readStoredReadonly(): boolean {
  return readStorage(STORAGE_KEYS.viewOnly) !== "0";
}

export function ViewModeProvider({ children }: { children: ReactNode }) {
  const [readonly, setReadonly] = useState(readStoredReadonly);

  useEffect(() => {
    // Storage may be unavailable (private mode); the toggle still works
    // for the session.
    writeStorage(STORAGE_KEYS.viewOnly, readonly ? "1" : "0");
  }, [readonly]);

  const toggleReadonly = useCallback(() => {
    setReadonly((current) => !current);
  }, []);

  const value = useMemo(() => ({ readonly, toggleReadonly }), [
    readonly,
    toggleReadonly,
  ]);

  return (
    <ViewModeContext.Provider value={value}>
      {children}
    </ViewModeContext.Provider>
  );
}
