import { useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

import { ThemeContext, type ThemeContextValue } from "@/hooks/use-theme";
import {
  applyTheme,
  DARK_QUERY,
  readThemePreference,
  resolveTheme,
  THEME_CHANGE_EVENT,
  writeThemePreference,
  type ThemePreference,
} from "@/lib/theme";

function subscribePreference(onChange: () => void) {
  // "storage" covers other tabs; the custom event covers this one.
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}

function subscribeSystem(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const systemPrefersDark = () => window.matchMedia(DARK_QUERY).matches;

/**
 * Keeps the light / dark / system choice in one place. The server and the first client render
 * use "system" and light so they match; the real values arrive right after hydration, and the
 * inline script in the document head has already painted the right colours.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribePreference,
    readThemePreference,
    (): ThemePreference => "system",
  );
  const prefersDark = useSyncExternalStore(subscribeSystem, systemPrefersDark, () => false);
  const resolvedTheme = resolveTheme(theme, prefersDark);

  useEffect(() => {
    // Read the live values instead of the render snapshot, which can be the server's during
    // hydration, so the page never flips to the wrong theme for a frame.
    applyTheme(resolveTheme(readThemePreference(), systemPrefersDark()));
  }, [theme, prefersDark]);

  const setTheme = useCallback((next: ThemePreference) => writeThemePreference(next), []);
  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
