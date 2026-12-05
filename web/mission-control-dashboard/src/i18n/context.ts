import { createContext } from "react";
import type { TranslationKey } from "./messages";
import type { InterpolationParams, Language, LocalizedText } from "./types";

export type I18nContextValue = {
  language: Language;
  locale: "vi-VN" | "en-US";
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, params?: InterpolationParams) => string;
  pick: (text: LocalizedText) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDecimal: (value: number, fractionDigits: number) => string;
  formatMs: (value: number, fractionDigits?: number) => string;
  formatRate: (value: number) => string;
  formatBytes: (bytes: number) => string;
  formatCoordinates: (x: number, y: number, fractionDigits?: number) => string;
  formatDateTime: (
    isoUtc: string,
    mode?: "time" | "datetime" | "utc",
  ) => string;
  formatRobotStatus: (status: string) => string;
  formatControlAction: (action: string) => string;
  formatTransferStage: (stage: string) => string;
};

export const I18nContext = createContext<I18nContextValue | null>(null);
