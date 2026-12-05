import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  MAX_BENCHMARK_IMPORT_BYTES,
  parseAndValidateBenchmarkJson,
  validateBenchmarkReport,
} from "../src/api/benchmarkValidation.ts";
import { transferScenarios, type TransferFrame } from "../src/api/transfer.ts";
import type { ControlFrame } from "../src/api/robotControl.ts";
import {
  deriveBidirectionalOutgoingLabel,
  deriveStreamingLaneParams,
  deriveTransferDiagramState,
} from "../src/components/rpc/diagramState.ts";
import { createLiveLaneStore } from "../src/components/rpc/useLivePacketQueue.ts";
import {
  encodeRobotRequest,
  formatHexByte,
} from "../src/utils/protobufInspector.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..", "..");

function makeChunkedFrame(overrides: Partial<TransferFrame> = {}): TransferFrame {
  return {
    transferId: "tx-1",
    mode: "chunked",
    rpcType: "Client Streaming",
    phase: "sending",
    dataBytes: 8 * 1024 * 1024,
    chunkBytes: 64 * 1024,
    plannedMessages: 128,
    serverLimitBytes: 4 * 1024 * 1024,
    grpcMessagesWritten: 42,
    payloadBytesWritten: 42 * 64 * 1024,
    lastMessageBytes: 65546,
    expectedSha256: "A".repeat(64),
    grpcStatus: null,
    detail: null,
    result: null,
    verified: null,
    ...overrides,
  };
}

describe("P7 R-04 Transfer lifecycle vs last observed frame", () => {
  const chunkedScenario = transferScenarios.find((s) => s.id === "chunked")!;

  it("stops active motion and outgoing lane when cancelled or errored mid-stream", () => {
    const midFrame = makeChunkedFrame();

    const running = deriveTransferDiagramState(
      chunkedScenario,
      midFrame,
      "running",
      true,
    );
    assert.equal(running.isRunning, true);
    assert.equal(running.outgoingEnabled, true);
    assert.equal(running.clientFocus, true);
    assert.equal(running.outgoingEventKey, "tr-chunk-tx-1-42");
    assert.equal(running.terminatedWithoutResult, false);

    // Cancelled mid-stream while frame.phase is still "sending"
    const cancelled = deriveTransferDiagramState(
      chunkedScenario,
      midFrame,
      "cancelled",
      false,
    );
    assert.equal(cancelled.isRunning, false);
    assert.equal(cancelled.outgoingEnabled, false);
    assert.equal(cancelled.outgoingEventKey, null);
    assert.equal(cancelled.clientFocus, false);
    assert.equal(cancelled.terminatedWithoutResult, true);
    assert.equal(cancelled.sceneErrorKind, "cancelled");

    // Connection error mid-stream
    const errored = deriveTransferDiagramState(
      chunkedScenario,
      midFrame,
      "error",
      false,
    );
    assert.equal(errored.isRunning, false);
    assert.equal(errored.outgoingEnabled, false);
    assert.equal(errored.terminatedWithoutResult, true);
    assert.equal(errored.sceneErrorKind, "connection-error");
  });

  it("settles cleanly on terminal gRPC ResourceExhausted and OK results", () => {
    const failed = deriveTransferDiagramState(
      chunkedScenario,
      makeChunkedFrame({
        phase: "failed",
        grpcStatus: "ResourceExhausted",
        detail: "Exceeds 4 MiB",
      }),
      "finished",
      false,
    );
    assert.equal(failed.isRunning, false);
    assert.equal(failed.outgoingEnabled, false);
    assert.equal(failed.incomingEnabled, true);
    assert.equal(failed.sceneErrorKind, "grpc-failed");

    const succeeded = deriveTransferDiagramState(
      chunkedScenario,
      makeChunkedFrame({
        phase: "success",
        grpcStatus: "OK",
        verified: true,
        grpcMessagesWritten: 128,
        payloadBytesWritten: 8 * 1024 * 1024,
        result: {
          bytesReceived: 8 * 1024 * 1024,
          messagesReceived: 128,
          sha256: "A".repeat(64),
        },
      }),
      "finished",
      false,
    );
    assert.equal(succeeded.isRunning, false);
    assert.equal(succeeded.requestClosed, true);
    assert.equal(succeeded.incomingEnabled, true);
    assert.equal(succeeded.sceneErrorKind, null);
  });
});

describe("P7 R-05 Live lane watermark, StrictMode safety & single opening token", () => {
  it("observes events during pause without replaying stale burst on resume", () => {
    const store = createLiveLaneStore(6, 5000);

    store.push("s1-1", "#1", "response");
    assert.equal(store.getSnapshot().length, 1);

    // Pause clears active visuals while keeping watermark
    store.clear(false);
    assert.equal(store.getSnapshot().length, 0);

    // Events 2 and 3 arrive while paused -> observe advances watermark only
    store.observe("s1-2");
    store.observe("s1-3");
    assert.equal(store.getSnapshot().length, 0);

    // Resume: re-evaluating with s1-3 must NOT push stale packet
    store.push("s1-3", "#3", "response");
    assert.equal(store.getSnapshot().length, 0);

    // Next fresh event s1-4 animates normally
    store.push("s1-4", "#4", "response");
    assert.deepEqual(
      store.getSnapshot().map((p) => p.id),
      ["s1-4"],
    );

    store.dispose();
  });

  it("preserves external store subscribers across StrictMode dispose/re-effect", () => {
    const store = createLiveLaneStore(6, 5000);
    let notifications = 0;
    const unsubscribe = store.subscribe(() => {
      notifications += 1;
    });

    store.push("e1", "#1", "response");
    assert.equal(notifications, 1);

    // Simulate React 19 StrictMode effect cleanup calling dispose()
    store.dispose();
    assert.equal(store.getSnapshot().length, 0);

    // Subsequent events must still notify the active useSyncExternalStore subscriber
    store.push("e2", "#2", "response");
    assert.equal(notifications, 2);
    assert.deepEqual(
      store.getSnapshot().map((p) => p.id),
      ["e2"],
    );

    unsubscribe();
    store.dispose();
  });

  it("expires packets after TTL cleanly", async () => {
    const store = createLiveLaneStore(6, 30);
    store.push("ttl-1", "#1", "response");
    assert.equal(store.getSnapshot().length, 1);

    await new Promise((r) => setTimeout(r, 70));
    assert.equal(store.getSnapshot().length, 0);
    store.dispose();
  });

  it("keeps one stable resetScope and one opening token across connecting -> watching", () => {
    const connecting = deriveStreamingLaneParams("connecting", 1, null, 0);
    const waiting = deriveStreamingLaneParams("waiting", 1, null, 0);
    const watching1 = deriveStreamingLaneParams("watching", 1, "stream-abc", 1);
    const watching2 = deriveStreamingLaneParams("watching", 1, "stream-abc", 2);

    assert.equal(connecting.resetScope, "watch-1");
    assert.equal(waiting.resetScope, "watch-1");
    assert.equal(watching1.resetScope, "watch-1");
    assert.equal(watching2.resetScope, "watch-1");

    assert.equal(connecting.outgoingEventKey, "srv-open-1");
    assert.equal(waiting.outgoingEventKey, "srv-open-1");
    assert.equal(watching1.outgoingEventKey, "srv-open-1");
    assert.equal(watching2.outgoingEventKey, "srv-open-1");

    // Second watch run gets a fresh scope and opening token
    const nextRun = deriveStreamingLaneParams("connecting", 2, null, 0);
    assert.equal(nextRun.resetScope, "watch-2");
    assert.equal(nextRun.outgoingEventKey, "srv-open-2");
  });
});

describe("P7 R-06 Bidirectional outgoing command label truthfulness", () => {
  const baseRobot = {
    robotId: "R1",
    x: 20,
    y: 30,
    speed: 0,
    batteryPercent: 100,
    status: "Idle",
    sequence: 1,
    observedAtUtc: "2026-12-05T14:00:00Z",
  };

  it("uses neutral Command #n when telemetry frame arrives or multiple commands are in flight", () => {
    const telemetryFrame: ControlFrame = {
      sessionId: "sess-1",
      grpcCommandsWritten: 2,
      grpcEventsRead: 5,
      grpcTelemetryRead: 4, // only 1 ack so far while 2 commands written
      kind: "telemetry",
      robot: baseRobot,
      ack: null,
    };

    const label = deriveBidirectionalOutgoingLabel(
      2,
      telemetryFrame,
      (a) => a,
      (n) => `Cmd #${n}`,
    );
    assert.equal(label, "Cmd #2");

    // Even an ACK frame when ackCount (1) !== commandsWritten (2) must stay neutral
    const laggedAck: ControlFrame = {
      ...telemetryFrame,
      kind: "ack",
      ack: {
        commandId: "c1",
        action: "Start",
        accepted: true,
        detail: "Mission started.",
      },
    };
    assert.equal(
      deriveBidirectionalOutgoingLabel(
        2,
        laggedAck,
        (a) => a,
        (n) => `Cmd #${n}`,
      ),
      "Cmd #2",
    );
  });

  it("uses server-confirmed ACK action only when 1:1 matched with commandsWritten", () => {
    const matchedAck: ControlFrame = {
      sessionId: "sess-1",
      grpcCommandsWritten: 2,
      grpcEventsRead: 6,
      grpcTelemetryRead: 4, // 6 - 4 = 2 acks === 2 commandsWritten
      kind: "ack",
      robot: baseRobot,
      ack: {
        commandId: "c2",
        action: "Pause",
        accepted: true,
        detail: "Robot paused.",
      },
    };

    assert.equal(
      deriveBidirectionalOutgoingLabel(
        2,
        matchedAck,
        (a) => `Action:${a}`,
        (n) => `Cmd #${n}`,
      ),
      "Action:Pause",
    );
  });
});

describe("P7 UI-09 Protobuf wire encoding accuracy", () => {
  const toHex = (bytes: number[]) => bytes.map(formatHexByte).join(" ");

  it("encodes R1, UTF-8 Đ, empty string, and 128-byte varint length identically to proto3", () => {
    assert.equal(toHex(encodeRobotRequest("R1").proto), "0A 02 52 31");
    assert.equal(toHex(encodeRobotRequest("Đ").proto), "0A 02 C4 90");
    assert.deepEqual(encodeRobotRequest("").proto, []);

    const encoded128 = encodeRobotRequest("a".repeat(128));
    assert.equal(toHex(encoded128.tag), "0A");
    assert.equal(toHex(encoded128.length), "80 01");
    assert.equal(encoded128.proto.length, 131);
  });
});

describe("P7.2 Recorded benchmark JSON runtime validation", () => {
  const realP5JsonPath = resolve(
    repoRoot,
    "benchmark-results",
    "benchmark-100-7ab0113ff9b84d428ff3fcdcd19c3769.json",
  );
  const realP5Raw = readFileSync(realP5JsonPath, "utf8");

  it("accepts a real unmodified P5 campaign report", () => {
    const result = parseAndValidateBenchmarkJson(realP5Raw);
    assert.equal(result.ok, true, result.ok ? "" : result.detail);
    if (result.ok) {
      assert.equal(result.report.recordCount, 100);
      assert.equal(result.report.valid, true);
      assert.equal(result.report.samples.length, 200);
    }
  });

  it("validates all bundled P7 Release campaign reports referenced in public/recorded-benchmarks/manifest.json", () => {
    const publicDir = resolve(repoRoot, "web", "mission-control-dashboard", "public");
    const manifestPath = resolve(publicDir, "recorded-benchmarks", "manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      campaignId: string;
      entries: { recordCount: number; runId: string; file: string }[];
    };

    assert.equal(manifest.entries.length, 3);
    assert.deepEqual(
      manifest.entries.map((e) => e.recordCount),
      [100, 1000, 10000],
    );

    for (const entry of manifest.entries) {
      const filePath = resolve(publicDir, entry.file.replace(/^\//, ""));
      const raw = readFileSync(filePath, "utf8");
      const result = parseAndValidateBenchmarkJson(raw);
      assert.equal(result.ok, true, `Bundled ${entry.file} failed: ${result.ok ? "" : result.detail}`);
      if (result.ok) {
        assert.equal(result.report.valid, true);
        assert.equal(result.report.runId, entry.runId);
        assert.equal(result.report.recordCount, entry.recordCount);
        assert.equal(result.report.samples.length, 200);
      }
    }
  });

  it("rejects malformed JSON and oversized files before parsing", () => {
    const badJson = parseAndValidateBenchmarkJson("{ not valid json");
    assert.equal(badJson.ok, false);
    if (!badJson.ok) assert.equal(badJson.code, "invalid_json");

    const oversized = parseAndValidateBenchmarkJson(
      "{}",
      MAX_BENCHMARK_IMPORT_BYTES + 1,
    );
    assert.equal(oversized.ok, false);
    if (!oversized.ok) assert.equal(oversized.code, "file_too_large");
  });

  it("rejects missing fields, unsupported counts, duplicate samples, tampered aggregates, and forged valid flag", () => {
    const base = JSON.parse(realP5Raw) as Record<string, unknown>;

    // Missing metadata
    const missing = { ...base, runId: "" };
    const rMissing = validateBenchmarkReport(missing);
    assert.equal(rMissing.ok, false);
    if (!rMissing.ok) assert.equal(rMissing.code, "invalid_metadata");

    // Unsupported recordCount
    const badCount = { ...base, recordCount: 500 };
    const rCount = validateBenchmarkReport(badCount);
    assert.equal(rCount.ok, false);
    if (!rCount.ok) assert.equal(rCount.code, "unsupported_record_count");

    // Duplicate sample key
    const dupSamples = structuredClone(base.samples as Record<string, unknown>[]);
    dupSamples[1] = structuredClone(dupSamples[0]);
    const rDup = validateBenchmarkReport({ ...base, samples: dupSamples });
    assert.equal(rDup.ok, false);
    if (!rDup.ok) assert.equal(rDup.code, "duplicate_sample");

    // Tampered aggregate metrics
    const tamperedRest = {
      ...(base.rest as Record<string, unknown>),
      p50Ms: 0.001,
    };
    const rTampered = validateBenchmarkReport({ ...base, rest: tamperedRest });
    assert.equal(rTampered.ok, false);
    if (!rTampered.ok) assert.equal(rTampered.code, "metrics_mismatch");

    // Forged valid=true when a sample failed (even if aggregates match!)
    const failedSamples = structuredClone(
      base.samples as Record<string, unknown>[],
    );
    failedSamples[0] = {
      ...failedSamples[0],
      responseBytes: null,
      error: "Request timed out.",
      success: false,
    };
    // Recompute accurate REST aggregates for the failed sample so only `valid: true` is forged
    const restOnly = failedSamples.filter((s) => s.protocol === "REST");
    const restSucc = restOnly.filter((s) => s.success);
    const lats = restSucc
      .map((s) => Number(s.latencyMs))
      .sort((a, b) => a - b);
    const totalSec =
      restOnly.reduce((a, s) => a + Number(s.latencyMs), 0) / 1000;
    const mid = Math.floor(lats.length / 2);
    const recomputedRest = {
      attempts: restOnly.length,
      successful: restSucc.length,
      errors: restOnly.length - restSucc.length,
      responseBytes: 9992,
      meanMs: lats.reduce((a, b) => a + b, 0) / lats.length,
      p50Ms: lats.length % 2 === 1 ? lats[mid] : (lats[mid - 1] + lats[mid]) / 2,
      p95Ms: lats[Math.ceil(0.95 * lats.length) - 1],
      effectiveRequestsPerSecond: restSucc.length / totalSec,
    };

    const rForged = validateBenchmarkReport({
      ...base,
      rest: recomputedRest,
      samples: failedSamples,
      valid: true,
    });
    assert.equal(rForged.ok, false);
    if (!rForged.ok) assert.equal(rForged.code, "forged_valid_flag");

    // Honest valid=false report passes structural check with valid=false preserved
    const rHonestInvalid = validateBenchmarkReport({
      ...base,
      rest: recomputedRest,
      samples: failedSamples,
      valid: false,
    });
    assert.equal(rHonestInvalid.ok, true);
    if (rHonestInvalid.ok) {
      assert.equal(rHonestInvalid.report.valid, false);
      assert.equal(rHonestInvalid.report.rest.errors, 1);
    }
  });
});
