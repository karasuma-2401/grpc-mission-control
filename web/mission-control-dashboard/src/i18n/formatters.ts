import type { InterpolationParams, Language, LocalizedText } from "./types";

const KiB = 1024;
const MiB = 1024 * KiB;

export function getLocale(language: Language): "vi-VN" | "en-US" {
  return language === "vi" ? "vi-VN" : "en-US";
}

export function pickLocalized(language: Language, text: LocalizedText): string {
  return language === "vi" ? text[0] : text[1];
}

export function interpolate(
  template: string,
  params?: InterpolationParams,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function formatNumber(
  value: number,
  language: Language,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(getLocale(language), options).format(value);
}

export function formatDecimal(
  value: number,
  language: Language,
  fractionDigits: number,
): string {
  return formatNumber(value, language, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

export function formatMs(
  value: number,
  language: Language,
  fractionDigits = 3,
): string {
  return `${formatDecimal(value, language, fractionDigits)} ms`;
}

export function formatRate(value: number, language: Language): string {
  return `${formatDecimal(value, language, 2)} req/s`;
}

export function formatBytesLocale(bytes: number, language: Language): string {
  if (bytes >= MiB) {
    return `${formatDecimal(bytes / MiB, language, 2)} MiB`;
  }
  if (bytes >= KiB) {
    return `${formatDecimal(bytes / KiB, language, 2)} KiB`;
  }
  return `${formatNumber(bytes, language)} B`;
}

export function formatCoordinates(
  x: number,
  y: number,
  language: Language,
  fractionDigits = 1,
): string {
  return `${formatDecimal(x, language, fractionDigits)}; ${formatDecimal(
    y,
    language,
    fractionDigits,
  )}`;
}

export function formatDateTime(
  isoUtc: string,
  language: Language,
  mode: "time" | "datetime" | "utc" = "datetime",
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return isoUtc;
  const locale = getLocale(language);

  if (mode === "time") {
    return new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date);
  }

  if (mode === "utc") {
    return (
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "UTC",
      }).format(date) + " UTC"
    );
  }

  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

const robotStatusMap: Record<string, LocalizedText> = {
  Idle: ["Sẵn sàng", "Idle"],
  Moving: ["Đang di chuyển", "Moving"],
  Paused: ["Tạm dừng", "Paused"],
  Completed: ["Hoàn thành", "Completed"],
};

export function formatRobotStatus(status: string, language: Language): string {
  const entry = robotStatusMap[status];
  return entry ? pickLocalized(language, entry) : status;
}

const controlActionMap: Record<string, LocalizedText> = {
  Start: ["Bắt đầu", "Start"],
  Pause: ["Tạm dừng", "Pause"],
  Resume: ["Tiếp tục", "Resume"],
  Reset: ["Đặt lại", "Reset"],
};

export function formatControlAction(
  action: string,
  language: Language,
): string {
  const entry = controlActionMap[action];
  return entry ? pickLocalized(language, entry) : action;
}

const transferStageMap: Record<string, LocalizedText> = {
  prepared: ["Đã chuẩn bị dữ liệu", "Payload prepared"],
  sending: ["Đang gửi dữ liệu", "Sending messages"],
  "awaiting-result": ["Đang chờ kết quả cuối", "Awaiting final result"],
  success: ["Hoàn tất thành công", "Completed successfully"],
  failed: ["Bị từ chối / Thất bại", "Rejected / Failed"],
};

export function formatTransferStage(
  stage: string,
  language: Language,
): string {
  const entry = transferStageMap[stage];
  return entry ? pickLocalized(language, entry) : stage;
}
