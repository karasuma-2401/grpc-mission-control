import type { Language } from "./types";

export const LANGUAGE_STORAGE_KEY = "mission-control.language";
export const DEFAULT_LANGUAGE: Language = "vi";

export function parseStoredLanguage(
  value: string | null | undefined,
): Language {
  return value === "vi" || value === "en" ? value : DEFAULT_LANGUAGE;
}

export function readStoredLanguage(
  storage?: Pick<Storage, "getItem"> | null,
): Language {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    if (!target) return DEFAULT_LANGUAGE;
    return parseStoredLanguage(target.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function writeStoredLanguage(
  language: Language,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    target?.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Storage unavailable; language still switches in memory.
  }
}

export function applyLanguageToDocument(language: Language): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language;
}
