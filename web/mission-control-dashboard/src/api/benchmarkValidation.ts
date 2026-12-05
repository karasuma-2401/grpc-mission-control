import type {
  BenchmarkMetrics,
  BenchmarkReport,
  BenchmarkSample,
  DatasetSize,
} from "./benchmark";

/**
 * 5 MiB ceiling before JSON.parse. A 200-sample P5/P7 report is ~45 KiB,
 * so 5 MiB gives >100x headroom while protecting the browser against accidental large files.
 */
export const MAX_BENCHMARK_IMPORT_BYTES = 5 * 1024 * 1024;

export type BenchmarkValidationErrorCode =
  | "file_too_large"
  | "invalid_json"
  | "invalid_root"
  | "invalid_metadata"
  | "unsupported_record_count"
  | "invalid_samples"
  | "duplicate_sample"
  | "sample_inconsistency"
  | "metrics_mismatch"
  | "forged_valid_flag";

export type BenchmarkValidationResult =
  | { ok: true; report: BenchmarkReport }
  | { ok: false; code: BenchmarkValidationErrorCode; detail: string };

const SUPPORTED_COUNTS = new Set<number>([100, 1000, 10000]);
const SHA256_HEX = /^[0-9a-fA-F]{64}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function approxEqual(a: number | null, b: number | null): boolean {
  if (a === null || b === null) return a === b;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const diff = Math.abs(a - b);
  const scale = Math.max(1, Math.abs(a), Math.abs(b));
  return diff <= Math.max(1e-3, 1e-4 * scale);
}

export function recomputeMetrics(
  samples: readonly BenchmarkSample[],
): BenchmarkMetrics {
  const successful = samples.filter((s) => s.success);
  const latencies = successful
    .map((s) => s.latencyMs)
    .sort((a, b) => a - b);

  const uniqueSizes = new Set(
    successful
      .map((s) => s.responseBytes)
      .filter((v): v is number => v !== null),
  );
  const responseBytes =
    successful.length > 0 && uniqueSizes.size === 1
      ? [...uniqueSizes][0]
      : null;

  const meanMs =
    latencies.length > 0
      ? latencies.reduce((acc, v) => acc + v, 0) / latencies.length
      : null;

  let p50Ms: number | null = null;
  if (latencies.length > 0) {
    const mid = Math.floor(latencies.length / 2);
    p50Ms =
      latencies.length % 2 === 1
        ? latencies[mid]
        : (latencies[mid - 1] + latencies[mid]) / 2;
  }

  let p95Ms: number | null = null;
  if (latencies.length > 0) {
    const idx = Math.ceil(0.95 * latencies.length) - 1;
    p95Ms = latencies[idx];
  }

  const totalSeconds =
    samples.reduce((acc, s) => acc + s.latencyMs, 0) / 1000.0;
  const effectiveRequestsPerSecond =
    totalSeconds > 0 ? successful.length / totalSeconds : 0;

  return {
    attempts: samples.length,
    successful: successful.length,
    errors: samples.length - successful.length,
    responseBytes,
    meanMs,
    p50Ms,
    p95Ms,
    effectiveRequestsPerSecond,
  };
}

function validateMetricsBlock(
  label: "REST" | "gRPC",
  raw: unknown,
  expected: BenchmarkMetrics,
): string | null {
  if (!isRecord(raw)) {
    return `${label} metrics block must be an object.`;
  }

  if (
    raw.attempts !== expected.attempts ||
    raw.successful !== expected.successful ||
    raw.errors !== expected.errors
  ) {
    return `${label} counts mismatch (expected ${expected.successful}/${expected.attempts}, errors ${expected.errors}).`;
  }

  if (raw.responseBytes !== expected.responseBytes) {
    return `${label} responseBytes mismatch (expected ${String(expected.responseBytes)}, got ${String(raw.responseBytes)}).`;
  }

  const rawMean = raw.meanMs === null ? null : Number(raw.meanMs);
  const rawP50 = raw.p50Ms === null ? null : Number(raw.p50Ms);
  const rawP95 = raw.p95Ms === null ? null : Number(raw.p95Ms);
  const rawRate = Number(raw.effectiveRequestsPerSecond);

  if (
    (raw.meanMs !== null && typeof raw.meanMs !== "number") ||
    (raw.p50Ms !== null && typeof raw.p50Ms !== "number") ||
    (raw.p95Ms !== null && typeof raw.p95Ms !== "number") ||
    typeof raw.effectiveRequestsPerSecond !== "number"
  ) {
    return `${label} numeric metrics have invalid types.`;
  }

  if (!approxEqual(rawMean, expected.meanMs)) {
    return `${label} meanMs does not match raw samples (expected ${expected.meanMs}, got ${rawMean}).`;
  }
  if (!approxEqual(rawP50, expected.p50Ms)) {
    return `${label} p50Ms does not match raw samples (expected ${expected.p50Ms}, got ${rawP50}).`;
  }
  if (!approxEqual(rawP95, expected.p95Ms)) {
    return `${label} p95Ms does not match raw samples (expected ${expected.p95Ms}, got ${rawP95}).`;
  }
  if (!approxEqual(rawRate, expected.effectiveRequestsPerSecond)) {
    return `${label} effectiveRequestsPerSecond does not match raw samples.`;
  }

  return null;
}

export function validateBenchmarkReport(
  value: unknown,
): BenchmarkValidationResult {
  if (!isRecord(value)) {
    return {
      ok: false,
      code: "invalid_root",
      detail: "Root JSON value must be a benchmark report object.",
    };
  }

  const requiredStrings = [
    "runId",
    "startedAtUtc",
    "endpoint",
    "runtime",
    "operatingSystem",
    "buildConfiguration",
    "datasetVersion",
    "datasetSha256",
    "transport",
    "compression",
  ] as const;

  for (const field of requiredStrings) {
    if (!isNonEmptyString(value[field])) {
      return {
        ok: false,
        code: "invalid_metadata",
        detail: `Missing or empty required string field: ${field}.`,
      };
    }
  }

  const startedAtMs = Date.parse(value.startedAtUtc as string);
  if (Number.isNaN(startedAtMs)) {
    return {
      ok: false,
      code: "invalid_metadata",
      detail: `startedAtUtc is not a valid ISO-8601 timestamp: ${String(value.startedAtUtc)}.`,
    };
  }

  if (!SHA256_HEX.test(value.datasetSha256 as string)) {
    return {
      ok: false,
      code: "invalid_metadata",
      detail: "datasetSha256 must be a 64-character hexadecimal SHA-256 digest.",
    };
  }

  if (
    typeof value.recordCount !== "number" ||
    !SUPPORTED_COUNTS.has(value.recordCount)
  ) {
    return {
      ok: false,
      code: "unsupported_record_count",
      detail: `recordCount must be 100, 1000, or 10000 (got ${String(value.recordCount)}).`,
    };
  }

  if (
    !isPositiveInt(value.rounds) ||
    value.rounds > 100 ||
    !isPositiveInt(value.requestsPerRound) ||
    value.requestsPerRound > 10000 ||
    !isNonNegativeInt(value.warmupsPerBlock) ||
    !isPositiveInt(value.callTimeoutSeconds) ||
    !isPositiveInt(value.processorCount) ||
    !isPositiveInt(value.concurrency)
  ) {
    return {
      ok: false,
      code: "invalid_metadata",
      detail:
        "Numeric benchmark configuration fields must be positive finite integers within bounds.",
    };
  }

  if (typeof value.valid !== "boolean") {
    return {
      ok: false,
      code: "invalid_metadata",
      detail: "Field 'valid' must be a boolean.",
    };
  }

  if (!Array.isArray(value.samples)) {
    return {
      ok: false,
      code: "invalid_samples",
      detail: "Field 'samples' must be an array.",
    };
  }

  const expectedTotalSamples = 2 * value.rounds * value.requestsPerRound;
  if (value.samples.length !== expectedTotalSamples) {
    return {
      ok: false,
      code: "invalid_samples",
      detail: `Expected ${expectedTotalSamples} samples (2 × ${value.rounds} × ${value.requestsPerRound}), found ${value.samples.length}.`,
    };
  }

  const seenKeys = new Set<string>();
  const validatedSamples: BenchmarkSample[] = [];

  for (let i = 0; i < value.samples.length; i += 1) {
    const rawSample = value.samples[i];
    if (!isRecord(rawSample)) {
      return {
        ok: false,
        code: "invalid_samples",
        detail: `Sample #${i} is not an object.`,
      };
    }

    const protocol = rawSample.protocol;
    if (protocol !== "REST" && protocol !== "gRPC") {
      return {
        ok: false,
        code: "invalid_samples",
        detail: `Sample #${i} has unsupported protocol: ${String(protocol)}.`,
      };
    }

    const round = rawSample.round;
    const iteration = rawSample.iteration;
    if (
      !isPositiveInt(round) ||
      round > value.rounds ||
      !isPositiveInt(iteration) ||
      iteration > value.requestsPerRound
    ) {
      return {
        ok: false,
        code: "invalid_samples",
        detail: `Sample #${i} round/iteration out of bounds (${String(round)}, ${String(iteration)}).`,
      };
    }

    const key = `${protocol}:${round}:${iteration}`;
    if (seenKeys.has(key)) {
      return {
        ok: false,
        code: "duplicate_sample",
        detail: `Duplicate sample key detected: ${key}.`,
      };
    }
    seenKeys.add(key);

    if (!isFiniteNonNegative(rawSample.latencyMs)) {
      return {
        ok: false,
        code: "sample_inconsistency",
        detail: `Sample ${key} has invalid latencyMs.`,
      };
    }

    if (typeof rawSample.success !== "boolean") {
      return {
        ok: false,
        code: "sample_inconsistency",
        detail: `Sample ${key} must include boolean 'success'.`,
      };
    }

    const errorValue = rawSample.error;
    if (errorValue !== null && typeof errorValue !== "string") {
      return {
        ok: false,
        code: "sample_inconsistency",
        detail: `Sample ${key} error must be string or null.`,
      };
    }

    if (rawSample.success) {
      if (errorValue !== null) {
        return {
          ok: false,
          code: "sample_inconsistency",
          detail: `Sample ${key} marked success=true but has non-null error.`,
        };
      }
      if (!isPositiveInt(rawSample.responseBytes)) {
        return {
          ok: false,
          code: "sample_inconsistency",
          detail: `Sample ${key} marked success=true must have positive integer responseBytes.`,
        };
      }
    } else {
      if (!isNonEmptyString(errorValue)) {
        return {
          ok: false,
          code: "sample_inconsistency",
          detail: `Sample ${key} marked success=false must have non-empty error detail.`,
        };
      }
      if (rawSample.responseBytes !== null) {
        return {
          ok: false,
          code: "sample_inconsistency",
          detail: `Sample ${key} marked success=false must have responseBytes=null.`,
        };
      }
    }

    validatedSamples.push({
      protocol,
      round,
      iteration,
      latencyMs: rawSample.latencyMs,
      responseBytes: rawSample.responseBytes as number | null,
      error: errorValue as string | null,
      success: rawSample.success,
    });
  }

  const restSamples = validatedSamples.filter((s) => s.protocol === "REST");
  const grpcSamples = validatedSamples.filter((s) => s.protocol === "gRPC");
  const expectedPerProtocol = value.rounds * value.requestsPerRound;
  if (
    restSamples.length !== expectedPerProtocol ||
    grpcSamples.length !== expectedPerProtocol
  ) {
    return {
      ok: false,
      code: "invalid_samples",
      detail: `Each protocol must have ${expectedPerProtocol} samples (REST=${restSamples.length}, gRPC=${grpcSamples.length}).`,
    };
  }

  const expectedRest = recomputeMetrics(restSamples);
  const expectedGrpc = recomputeMetrics(grpcSamples);

  const restMismatch = validateMetricsBlock("REST", value.rest, expectedRest);
  if (restMismatch) {
    return { ok: false, code: "metrics_mismatch", detail: restMismatch };
  }

  const grpcMismatch = validateMetricsBlock("gRPC", value.grpc, expectedGrpc);
  if (grpcMismatch) {
    return { ok: false, code: "metrics_mismatch", detail: grpcMismatch };
  }

  const expectedValid =
    expectedRest.errors === 0 &&
    expectedGrpc.errors === 0 &&
    expectedRest.responseBytes !== null &&
    expectedGrpc.responseBytes !== null;

  if (value.valid !== expectedValid) {
    return {
      ok: false,
      code: "forged_valid_flag",
      detail: `Report 'valid' flag (${String(value.valid)}) contradicts raw sample verification (${String(expectedValid)}).`,
    };
  }

  const report: BenchmarkReport = {
    runId: value.runId as string,
    startedAtUtc: value.startedAtUtc as string,
    endpoint: value.endpoint as string,
    runtime: value.runtime as string,
    operatingSystem: value.operatingSystem as string,
    processorCount: value.processorCount,
    buildConfiguration: value.buildConfiguration as string,
    datasetVersion: value.datasetVersion as string,
    datasetSha256: value.datasetSha256 as string,
    recordCount: value.recordCount as DatasetSize,
    rounds: value.rounds,
    requestsPerRound: value.requestsPerRound,
    warmupsPerBlock: value.warmupsPerBlock,
    callTimeoutSeconds: value.callTimeoutSeconds,
    transport: value.transport as string,
    compression: value.compression as string,
    concurrency: value.concurrency,
    rest: expectedRest,
    grpc: expectedGrpc,
    samples: validatedSamples,
    valid: expectedValid,
  };

  return { ok: true, report };
}

export function parseAndValidateBenchmarkJson(
  rawText: string,
  byteLength = new TextEncoder().encode(rawText).length,
): BenchmarkValidationResult {
  if (byteLength > MAX_BENCHMARK_IMPORT_BYTES) {
    return {
      ok: false,
      code: "file_too_large",
      detail: `File size (${byteLength} bytes) exceeds the ${MAX_BENCHMARK_IMPORT_BYTES} byte limit.`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    return {
      ok: false,
      code: "invalid_json",
      detail: error instanceof Error ? error.message : "Malformed JSON.",
    };
  }

  return validateBenchmarkReport(parsed);
}
