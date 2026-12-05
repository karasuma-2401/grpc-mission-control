export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "mission-control.theme";
export const DEFAULT_THEME: Theme = "light";

export function parseStoredTheme(value: string | null | undefined): Theme {
  return value === "dark" || value === "light" ? value : DEFAULT_THEME;
}

export function readStoredTheme(storage?: Pick<Storage, "getItem"> | null): Theme {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    if (!target) return DEFAULT_THEME;
    return parseStoredTheme(target.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

export function writeStoredTheme(
  theme: Theme,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    target?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage unavailable (private mode / quota); keep working in memory.
  }
}

export function applyThemeToDocument(theme: Theme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}
