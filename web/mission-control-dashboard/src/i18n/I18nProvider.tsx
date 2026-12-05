import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nContext, type I18nContextValue } from "./context";
import {
  formatBytesLocale,
  formatControlAction,
  formatCoordinates,
  formatDateTime,
  formatDecimal,
  formatMs,
  formatNumber,
  formatRate,
  formatRobotStatus,
  formatTransferStage,
  getLocale,
  interpolate,
  pickLocalized,
} from "./formatters";
import { messages, type TranslationKey } from "./messages";
import {
  applyLanguageToDocument,
  readStoredLanguage,
  writeStoredLanguage,
} from "./storage";
import type { InterpolationParams, Language, LocalizedText } from "./types";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() =>
    readStoredLanguage(),
  );

  useEffect(() => {
    applyLanguageToDocument(language);
    writeStoredLanguage(language);
  }, [language]);

  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      locale: getLocale(language),
      setLanguage,
      t: (key: TranslationKey, params?: InterpolationParams) =>
        interpolate(pickLocalized(language, messages[key]), params),
      pick: (text: LocalizedText) => pickLocalized(language, text),
      formatNumber: (v, opts) => formatNumber(v, language, opts),
      formatDecimal: (v, digits) => formatDecimal(v, language, digits),
      formatMs: (v, digits) => formatMs(v, language, digits),
      formatRate: (v) => formatRate(v, language),
      formatBytes: (b) => formatBytesLocale(b, language),
      formatCoordinates: (x, y, digits) =>
        formatCoordinates(x, y, language, digits),
      formatDateTime: (iso, mode) => formatDateTime(iso, language, mode),
      formatRobotStatus: (status) => formatRobotStatus(status, language),
      formatControlAction: (action) => formatControlAction(action, language),
      formatTransferStage: (stage) => formatTransferStage(stage, language),
    }),
    [language, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
