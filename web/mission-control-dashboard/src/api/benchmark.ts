export type DatasetSize = 100 | 1000 | 10000;

export type BenchmarkSample = {
  protocol: "REST" | "gRPC";
  round: number;
  iteration: number;

  latencyMs: number;
  responseBytes: number | null;

  error: string | null;
  success: boolean;
};

export type BenchmarkMetrics = {
  attempts: number;
  successful: number;
  errors: number;

  responseBytes: number | null;

  meanMs: number | null;
  p50Ms: number | null;
  p95Ms: number | null;

  effectiveRequestsPerSecond: number;
};

export type BenchmarkReport = {
  runId: string;
  startedAtUtc: string;

  endpoint: string;
  runtime: string;
  operatingSystem: string;
  processorCount: number;
  buildConfiguration: string;

  datasetVersion: string;
  datasetSha256: string;

  recordCount: number;
  rounds: number;
  requestsPerRound: number;
  warmupsPerBlock: number;
  callTimeoutSeconds: number;

  transport: string;
  compression: string;
  concurrency: number;

  rest: BenchmarkMetrics;
  grpc: BenchmarkMetrics;

  samples: BenchmarkSample[];

  valid: boolean;
};

export async function runBenchmark(
  count: DatasetSize,
  signal: AbortSignal,
): Promise<BenchmarkReport> {
  const response = await fetch(`/api/benchmark/run?count=${count}`, {
    method: "POST",
    cache: "no-store",
    signal,

    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => null);

    throw new Error(
      problem?.detail ?? problem?.message ?? `HTTP ${response.status}`,
    );
  }

  return (await response.json()) as BenchmarkReport;
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], {
    type: mimeType,
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export type BenchmarkExportSource = "live" | "recorded";

export function exportBenchmarkJson(
  report: BenchmarkReport,
  source: BenchmarkExportSource = "live",
) {
  const prefix = source === "recorded" ? "benchmark-recorded" : "benchmark";
  downloadFile(
    `${prefix}-${report.recordCount}-${report.runId}.json`,

    JSON.stringify(report, null, 2),

    "application/json",
  );
}

export function serializeBenchmarkCsv(report: BenchmarkReport): string {
  function escape(value: unknown): string {
    return `"${String(value ?? "").replaceAll('"', '""')}"`;
  }

  const header =
    "protocol,round,iteration,latency_ms," + "response_bytes,success,error";

  const rows = report.samples.map((sample) =>
    [
      sample.protocol,
      sample.round,
      sample.iteration,
      sample.latencyMs,
      sample.responseBytes,
      sample.success,
      sample.error,
    ]
      .map(escape)
      .join(","),
  );

  return [header, ...rows].join("\r\n");
}

export function exportBenchmarkCsv(
  report: BenchmarkReport,
  source: BenchmarkExportSource = "live",
) {
  const prefix = source === "recorded" ? "benchmark-recorded" : "benchmark";
  downloadFile(
    `${prefix}-${report.recordCount}-${report.runId}.csv`,

    serializeBenchmarkCsv(report),

    "text/csv;charset=utf-8",
  );
}
