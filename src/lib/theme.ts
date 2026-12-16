/**
 * Theme helpers shared by the provider and the inline script that runs before first paint.
 * The choice is stored per browser, under its own key, so "Reset demo data" never changes it.
 * When the backend exists this preference moves to the user's profile; only this module and the
 * provider need to change.
 */

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "sedata.theme";
export const THEME_CHANGE_EVENT = "sedata:theme-change";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Browser chrome colours (address bar on mobile). They match --background in each theme. */
export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#faf9fd",
  dark: "#0e0b1d",
};

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function readThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    // Blocked storage must never stop the app from opening.
    return "system";
  }
}

export function writeThemePreference(preference: ThemePreference): void {
  try {
    if (preference === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // The choice still applies for this visit even if it can't be saved.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}

/** Puts the resolved theme on the page. Safe to call repeatedly. */
export function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}

/**
 * Runs in the document head before the first paint, so a returning visitor never sees a flash
 * of the wrong theme. Keep it dependency-free and in step with the functions above.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=t==="dark"||(t!=="light"&&window.matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?${JSON.stringify(
  THEME_COLORS.dark,
)}:${JSON.stringify(THEME_COLORS.light)});}catch(e){}})();`;
