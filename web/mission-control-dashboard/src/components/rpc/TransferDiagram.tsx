import {
  MiB,
  type TransferFrame,
  type TransferScenario,
} from "../../api/transfer";
import type { TransferPhase } from "../../hooks/useTransfer";
import { useI18n } from "../../i18n/useI18n";
import RpcScene from "../illustrations/RpcScene";
import { deriveTransferDiagramState } from "./diagramState";
import { useLiveLane } from "./useLivePacketQueue";

type TransferDiagramProps = {
  scenario: TransferScenario;
  frame: TransferFrame | null;
  phase: TransferPhase;
  active: boolean;
};

export default function TransferDiagram({
  scenario,
  frame,
  phase,
  active,
}: TransferDiagramProps) {
  const { t, formatBytes, formatNumber } = useI18n();

  const dataBytes = frame?.dataBytes ?? scenario.dataBytes;
  const serverLimit = frame?.serverLimitBytes ?? 4 * MiB;
  const plannedMessages = frame?.plannedMessages ?? scenario.plannedMessages;
  const messagesWritten = frame?.grpcMessagesWritten ?? 0;
  const payloadWritten = frame?.payloadBytesWritten ?? 0;
  const progress = Math.min(100, (payloadWritten / dataBytes) * 100);
  const verified = frame?.verified === true;
  const rejected = frame?.grpcStatus === "ResourceExhausted";
  const blockCount = Math.min(plannedMessages, 128);

  const visual = deriveTransferDiagramState(scenario, frame, phase, active);
  const resetScope = frame?.transferId ?? `${scenario.id}-${phase}`;

  const outgoing = useLiveLane({
    eventKey: visual.outgoingEventKey,
    label: scenario.streaming
      ? t("transfer.diagram.chunkPacket", { count: messagesWritten })
      : formatBytes(dataBytes),
    tone: rejected ? "error" : "request",
    enabled: visual.outgoingEnabled,
    resetScope,
  });

  const incoming = useLiveLane({
    eventKey: visual.incomingEventKey,
    label:
      frame?.phase === "failed"
        ? (frame.grpcStatus ?? t("common.failed"))
        : t("transfer.diagram.resultPacket"),
    tone: frame?.phase === "failed" ? "error" : "response",
    enabled: visual.incomingEnabled,
    resetScope,
  });

  const sceneError =
    visual.sceneErrorKind === "grpc-failed"
      ? (frame?.grpcStatus ?? t("common.failed"))
      : visual.sceneErrorKind === "connection-error"
        ? t("transfer.phase.error")
        : visual.sceneErrorKind === "cancelled"
          ? t("transfer.phase.cancelled")
          : undefined;

  return (
    <div className="rounded-panel border border-line bg-paper p-4">
      <RpcScene
        mode="live"
        requestLabel={
          scenario.streaming
            ? `DataChunk · ${formatNumber(messagesWritten)}/${formatNumber(plannedMessages)}`
            : "UploadUnaryRequest × 1"
        }
        responseLabel="UploadResult × 1"
        active={visual.isRunning}
        clientFocus={visual.clientFocus}
        serverFocus={visual.serverFocus}
        requestClosed={visual.requestClosed}
        limitBarrier={
          (frame?.chunkBytes ?? scenario.chunkBytes) > serverLimit || rejected
        }
        outgoingPackets={outgoing}
        incomingPackets={incoming}
        coalescedNote={scenario.streaming}
        error={sceneError}
      />

      <p className="mt-3 font-mono text-xs text-muted">
        {t("transfer.diagram.serverLimit", {
          limit: formatBytes(serverLimit),
        })}
      </p>

      {/* Request message visualization */}
      <section className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold">{t("transfer.diagram.reqTitle")}</p>

          <p className="text-xs text-muted">
            {t("transfer.diagram.planned", {
              count: formatNumber(plannedMessages),
            })}
          </p>
        </div>

        {blockCount === 1 ? (
          <div
            className={`rounded-lg border border-ink p-5 text-center ${
              rejected
                ? "bg-rose text-on-rose"
                : verified
                  ? "bg-sage text-on-sage"
                  : "bg-apricot text-on-apricot"
            }`}
          >
            <p className="text-2xl font-bold tabular-nums">
              {formatBytes(dataBytes)}
            </p>

            <p className="mt-2 text-xs">{t("transfer.diagram.oneMessage")}</p>

            {rejected && (
              <p className="mt-2 font-mono text-sm font-bold">
                ResourceExhausted
              </p>
            )}

            {verified && (
              <p className="mt-2 text-sm font-bold">
                {t("transfer.diagram.verifiedByResult")}
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-8 gap-1 sm:grid-cols-16">
            {Array.from({ length: blockCount }, (_, index) => {
              const written = index < messagesWritten;
              const chunkState = verified
                ? t("transfer.diagram.chunkState.verified")
                : written
                  ? t("transfer.diagram.chunkState.written")
                  : t("transfer.diagram.chunkState.planned");

              return (
                <div
                  key={index}
                  title={t("transfer.diagram.chunkTooltip", {
                    index: index + 1,
                    state: chunkState,
                  })}
                  className={`flex aspect-square items-center justify-center rounded-sm border border-line font-mono text-[9px] font-semibold transition-colors ${
                    verified
                      ? "bg-sage text-on-sage"
                      : written
                        ? "bg-apricot text-on-apricot"
                        : "bg-surface text-muted"
                  }`}
                >
                  {index + 1}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span
              className="size-3 rounded-sm border border-line bg-surface"
              aria-hidden="true"
            />
            {t("transfer.diagram.legendPlanned")}
          </span>

          <span className="flex items-center gap-1.5">
            <span
              className="size-3 rounded-sm border border-request bg-apricot"
              aria-hidden="true"
            />
            {t("transfer.diagram.legendWritten")}
          </span>

          <span className="flex items-center gap-1.5">
            <span
              className="size-3 rounded-sm border border-response bg-sage"
              aria-hidden="true"
            />
            {t("transfer.diagram.legendVerified")}
          </span>
        </div>
      </section>

      {/* Client-side writing progress */}
      {scenario.streaming && (
        <section className="mt-5">
          <div className="mb-2 flex justify-between gap-2 text-xs">
            <span>
              {visual.terminatedWithoutResult
                ? t("transfer.diagram.progressLastObserved")
                : t("transfer.diagram.progressLabel")}
            </span>

            <span className="font-mono font-bold tabular-nums">
              {formatNumber(messagesWritten)}/{formatNumber(plannedMessages)}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={t("transfer.diagram.progressAria")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-4 overflow-hidden rounded-sm border border-line bg-surface"
          >
            <div
              style={{ width: `${progress}%` }}
              className={`h-full transition-[width,background-color] duration-150 motion-reduce:transition-none ${
                verified ? "bg-sage" : "bg-apricot"
              }`}
            />
          </div>

          <p className="mt-2 font-mono text-xs text-muted tabular-nums">
            {formatBytes(payloadWritten)} / {formatBytes(dataBytes)}
          </p>
        </section>
      )}

      {/* Final response */}
      <div className="mt-5 rounded-lg border border-line bg-surface p-4 text-center">
        <p className="font-mono text-xs font-bold text-muted">
          {t("transfer.diagram.serverResponse")}
        </p>

        <p
          className={`mt-2 text-sm font-bold ${
            rejected || visual.sceneErrorKind === "connection-error"
              ? "text-danger-text"
              : verified
                ? "text-response-text"
                : "text-muted"
          }`}
        >
          {frame?.grpcStatus
            ? frame.grpcStatus === "OK"
              ? "UploadResult × 1"
              : t("transfer.diagram.statusPrefix", { status: frame.grpcStatus })
            : visual.sceneErrorKind === "cancelled"
              ? t("transfer.diagram.cancelledNoResult")
              : visual.sceneErrorKind === "connection-error"
                ? t("transfer.diagram.errorNoResult")
                : t("transfer.diagram.waitingResult")}
        </p>
      </div>
    </div>
  );
}
