import type { ControlFrame } from "../../api/robotControl";
import type { TransferFrame, TransferScenario } from "../../api/transfer";
import type { TelemetryPhase } from "../../hooks/useTelemetry";
import type { TransferPhase } from "../../hooks/useTransfer";

export type TransferDiagramState = {
  isRunning: boolean;
  clientFocus: boolean;
  serverFocus: boolean;
  requestClosed: boolean;
  outgoingEnabled: boolean;
  outgoingEventKey: string | null;
  incomingEnabled: boolean;
  incomingEventKey: string | null;
  terminatedWithoutResult: boolean;
  sceneErrorKind: "grpc-failed" | "connection-error" | "cancelled" | null;
};

/**
 * Pure R-04 helper: separates hook lifecycle (`active`, `phase`) from last observed `frame`.
 * When cancelled or errored mid-stream, motion and outgoing lanes stop immediately while
 * preserving the last observed counters truthfully.
 */
export function deriveTransferDiagramState(
  scenario: TransferScenario,
  frame: TransferFrame | null,
  phase: TransferPhase,
  active: boolean,
): TransferDiagramState {
  const messagesWritten = frame?.grpcMessagesWritten ?? 0;

  const isRunning =
    active &&
    (frame?.phase === "sending" ||
      frame?.phase === "awaiting-result" ||
      phase === "connecting" ||
      phase === "running");

  const sendingFrame = isRunning && frame?.phase === "sending";
  const awaitingFrame = isRunning && frame?.phase === "awaiting-result";

  const outgoingEventKey =
    isRunning && frame
      ? scenario.streaming && messagesWritten > 0
        ? `tr-chunk-${frame.transferId}-${messagesWritten}`
        : frame.phase === "sending" && !scenario.streaming
          ? `tr-unary-${frame.transferId}`
          : null
      : null;

  const hasTerminalFrame = Boolean(
    frame && (frame.result || frame.phase === "failed"),
  );

  const incomingEventKey = frame?.result
    ? `tr-res-${frame.transferId}`
    : frame?.phase === "failed"
      ? `tr-err-${frame.transferId}`
      : null;

  const terminatedWithoutResult =
    !active &&
    (phase === "cancelled" || phase === "error") &&
    !frame?.grpcStatus;

  const sceneErrorKind =
    frame?.phase === "failed"
      ? "grpc-failed"
      : !active && phase === "error"
        ? "connection-error"
        : !active && phase === "cancelled" && !frame?.grpcStatus
          ? "cancelled"
          : null;

  return {
    isRunning,
    clientFocus: sendingFrame,
    serverFocus: awaitingFrame || (Boolean(frame?.result) && phase === "finished"),
    requestClosed:
      scenario.streaming &&
      (awaitingFrame || frame?.phase === "success"),
    outgoingEnabled: isRunning,
    outgoingEventKey,
    incomingEnabled: hasTerminalFrame,
    incomingEventKey,
    terminatedWithoutResult,
    sceneErrorKind,
  };
}

export type StreamingLaneDerivation = {
  active: boolean;
  opening: boolean;
  watching: boolean;
  resetScope: string;
  outgoingEventKey: string | null;
  incomingEventKey: string | null;
};

/**
 * Pure R-05 helper: produces a single stable scope and single opening token per watch run,
 * preventing duplicate opening animations when `streamId` arrives on the first frame.
 */
export function deriveStreamingLaneParams(
  phase: TelemetryPhase,
  runSeq: number,
  streamId: string | null,
  messagesReceived: number,
): StreamingLaneDerivation {
  const watching = phase === "watching";
  const opening = phase === "connecting" || phase === "waiting";
  const active = opening || watching;

  const resetScope = active ? `watch-${runSeq}` : `inactive-${phase}-${runSeq}`;

  return {
    active,
    opening,
    watching,
    resetScope,
    outgoingEventKey: active && runSeq > 0 ? `srv-open-${runSeq}` : null,
    incomingEventKey:
      watching && streamId && messagesReceived > 0
        ? `srv-msg-${streamId}-${messagesReceived}`
        : null,
  };
}

/**
 * Pure R-06 helper: derives a truthful label for the reported `commandsWritten` counter
 * without trusting unconfirmed client-side `lastSubmitted` when multiple commands may be in flight.
 */
export function deriveBidirectionalOutgoingLabel(
  commandsWritten: number,
  latest: ControlFrame | null,
  formatAction: (action: string) => string,
  formatNeutral: (count: number) => string,
): string {
  if (
    latest &&
    latest.kind === "ack" &&
    latest.ack &&
    commandsWritten > 0 &&
    latest.grpcEventsRead - latest.grpcTelemetryRead === commandsWritten
  ) {
    return formatAction(latest.ack.action);
  }
  return formatNeutral(commandsWritten);
}
