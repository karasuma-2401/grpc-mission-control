export type TransferMode =
  | "small-unary"
  | "oversized-unary"
  | "chunked"
  | "oversized-stream";

export type TransferScenario = {
  id: TransferMode;
  title: string;
  description: string;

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
    title: "A. Normal Unary",
    description: "Send 1 MiB in a single request.",
    streaming: false,
    dataBytes: 1 * MiB,
    chunkBytes: 1 * MiB,
    plannedMessages: 1,
    expectedStatus: "OK",
  },
  {
    id: "oversized-unary",
    title: "B. Oversized Unary",
    description: "Send 8 MiB in a single request.",
    streaming: false,
    dataBytes: 8 * MiB,
    chunkBytes: 8 * MiB,
    plannedMessages: 1,
    expectedStatus: "ResourceExhausted",
  },
  {
    id: "chunked",
    title: "C. Chunked Streaming",
    description: "Send 8 MiB using 128 smaller chunks.",
    streaming: true,
    dataBytes: 8 * MiB,
    chunkBytes: 64 * KiB,
    plannedMessages: 128,
    expectedStatus: "OK",
  },
  {
    id: "oversized-stream",
    title: "D. Oversized Streaming",
    description: "Send 8 MiB using a single large chunk.",
    streaming: true,
    dataBytes: 8 * MiB,
    chunkBytes: 8 * MiB,
    plannedMessages: 1,
    expectedStatus: "ResourceExhausted",
  },
];

export function formatBytes(bytes: number): string {
  if (bytes >= MiB) {
    return `${(bytes / MiB).toFixed(2)} MiB`;
  }

  if (bytes >= KiB) {
    return `${(bytes / KiB).toFixed(2)} KiB`;
  }

  return `${bytes.toLocaleString("en-US")} B`;
}
