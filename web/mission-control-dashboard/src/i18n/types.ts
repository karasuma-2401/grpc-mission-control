export type Language = "vi" | "en";

export type LocalizedText = readonly [vi: string, en: string];

export type InterpolationParams = Record<string, string | number>;
