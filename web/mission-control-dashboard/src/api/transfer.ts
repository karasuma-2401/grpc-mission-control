import { formatBytesLocale } from "../i18n/formatters";
import type { Language, LocalizedText } from "../i18n/types";

export type TransferMode =
  | "small-unary"
  | "oversized-unary"
  | "chunked"
  | "oversized-stream";

export type TransferScenario = {
  id: TransferMode;
  title: LocalizedText;
  description: LocalizedText;

  streaming: boolean;

  dataBytes: number;
  chunkBytes: number;
  plannedMessages: number;

  expectedStatus: "OK" | "ResourceExhausted";
};

export type UploadSummary = {
  bytesReceived: number;
  messagesReceived: number;
  sha256: string;
};

export type TransferFrame = {
  transferId: string;

  mode: TransferMode;
  rpcType: string;

  phase: "prepared" | "sending" | "awaiting-result" | "success" | "failed";

  dataBytes: number;
  chunkBytes: number;
  plannedMessages: number;

  serverLimitBytes: number;

  grpcMessagesWritten: number | null;
  payloadBytesWritten: number | null;

  lastMessageBytes: number | null;

  expectedSha256: string;

  grpcStatus: string | null;
  detail: string | null;

  result: UploadSummary | null;

  verified: boolean | null;
};

export const KiB = 1024;
export const MiB = 1024 * KiB;

export const transferScenarios: TransferScenario[] = [
  {
    id: "small-unary",
    title: ["A. Unary thông thường", "A. Normal Unary"],
    description: [
      "Gửi 1 MiB trong một yêu cầu duy nhất.",
      "Send 1 MiB in a single request.",
    ],
    streaming: false,
    dataBytes: 1 * MiB,
    chunkBytes: 1 * MiB,
    plannedMessages: 1,
    expectedStatus: "OK",
  },
  {
    id: "oversized-unary",
    title: ["B. Unary vượt ngưỡng", "B. Oversized Unary"],
    description: [
      "Gửi 8 MiB trong một yêu cầu duy nhất (vượt giới hạn 4 MiB).",
      "Send 8 MiB in a single request (exceeds 4 MiB limit).",
    ],
    streaming: false,
    dataBytes: 8 * MiB,
    chunkBytes: 8 * MiB,
    plannedMessages: 1,
    expectedStatus: "ResourceExhausted",
  },
  {
    id: "chunked",
    title: ["C. Streaming chia nhỏ (Chunked)", "C. Chunked Streaming"],
    description: [
      "Gửi 8 MiB bằng 128 chunk nhỏ kích thước 64 KiB.",
      "Send 8 MiB using 128 smaller 64 KiB chunks.",
    ],
    streaming: true,
    dataBytes: 8 * MiB,
    chunkBytes: 64 * KiB,
    plannedMessages: 128,
    expectedStatus: "OK",
  },
  {
    id: "oversized-stream",
    title: ["D. Streaming vượt ngưỡng", "D. Oversized Streaming"],
    description: [
      "Gửi 8 MiB trong một chunk duy nhất (vẫn vượt giới hạn mỗi thông điệp).",
      "Send 8 MiB using a single large chunk (still exceeds per-message limit).",
    ],
    streaming: true,
    dataBytes: 8 * MiB,
    chunkBytes: 8 * MiB,
    plannedMessages: 1,
    expectedStatus: "ResourceExhausted",
  },
];

export function formatBytes(bytes: number, language: Language = "vi"): string {
  return formatBytesLocale(bytes, language);
}
