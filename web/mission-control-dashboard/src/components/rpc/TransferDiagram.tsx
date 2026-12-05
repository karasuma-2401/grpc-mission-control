import {
  formatBytes,
  MiB,
  type TransferFrame,
  type TransferScenario,
} from "../../api/transfer";
import RpcScene from "../illustrations/RpcScene";

type TransferDiagramProps = {
  scenario: TransferScenario;
  frame: TransferFrame | null;
};

export default function TransferDiagram({
  scenario,
  frame,
}: TransferDiagramProps) {
  const dataBytes = frame?.dataBytes ?? scenario.dataBytes;

  const serverLimit = frame?.serverLimitBytes ?? 4 * MiB;

  const plannedMessages = frame?.plannedMessages ?? scenario.plannedMessages;

  const messagesWritten = frame?.grpcMessagesWritten ?? 0;

  const payloadWritten = frame?.payloadBytesWritten ?? 0;

  const progress = Math.min(100, (payloadWritten / dataBytes) * 100);

  const verified = frame?.verified === true;

  const rejected = frame?.grpcStatus === "ResourceExhausted";

  const blockCount = Math.min(plannedMessages, 128);

  return (
    <div
      className="rounded-panel border
                    border-line bg-paper p-4"
    >
      {/* Client / Server architecture */}
      <RpcScene
        requestLabel={
          scenario.streaming
            ? `DataChunk · ${messagesWritten}/${plannedMessages}`
            : "UploadUnaryRequest × 1"
        }
        responseLabel="UploadResult × 1"
        active={
          frame?.phase === "sending" || frame?.phase === "awaiting-result"
        }
        outgoing={
          scenario.streaming && messagesWritten > 0
            ? {
                key: String(messagesWritten),
                label: `Chunk #${messagesWritten}`,
              }
            : frame?.phase === "sending" && !scenario.streaming
              ? {
                  key: "unary-upload",
                  label: formatBytes(dataBytes),
                }
              : undefined
        }
        incoming={
          frame?.result
            ? {
                key: frame.transferId,
                label: "Result",
              }
            : undefined
        }
        error={
          frame?.phase === "failed"
            ? (frame.grpcStatus ?? "Transfer failed")
            : undefined
        }
      />

      <p className="mt-3 font-mono text-xs text-muted">
        Server receive limit: {formatBytes(serverLimit)}
        {" · Per message"}
      </p>

      {/* Request message visualization */}
      <section className="mt-6">
        <div
          className="mb-3 flex flex-wrap
                        items-center
                        justify-between gap-2"
        >
          <p className="text-sm font-bold">Request messages</p>

          <p className="text-xs text-muted">{plannedMessages} planned</p>
        </div>

        {blockCount === 1 ? (
          <div
            className={`rounded-lg border
                        border-ink p-5
                        text-center ${
                          rejected
                            ? "bg-rose"
                            : verified
                              ? "bg-sage"
                              : "bg-apricot"
                        }`}
          >
            <p className="text-2xl font-bold">{formatBytes(dataBytes)}</p>

            <p className="mt-2 text-xs">One request message</p>

            {rejected && (
              <p
                className="mt-2 text-sm
                            font-bold text-red-900"
              >
                ResourceExhausted
              </p>
            )}

            {verified && (
              <p
                className="mt-2 text-sm
                            font-bold text-sage-dark"
              >
                Verified by final result
              </p>
            )}
          </div>
        ) : (
          <div
            className="grid grid-cols-8
                          gap-1 sm:grid-cols-16"
          >
            {Array.from({ length: blockCount }, (_, index) => {
              const written = index < messagesWritten;

              return (
                <div
                  key={index}
                  title={
                    `Chunk ${index + 1}: ` +
                    (verified
                      ? "Final result verified"
                      : written
                        ? "Client write completed"
                        : "Planned")
                  }
                  className={`flex aspect-square
                                items-center justify-center
                                rounded-sm border
                                border-line
                                text-[9px]
                                transition-colors ${
                                  verified
                                    ? "bg-sage text-sage-dark"
                                    : written
                                      ? "bg-apricot text-ink"
                                      : "bg-surface text-muted"
                                }`}
                >
                  {index + 1}
                </div>
              );
            })}
          </div>
        )}

        <div
          className="mt-3 flex flex-wrap
                        gap-4 text-xs text-muted"
        >
          <span className="flex items-center gap-1">
            <span
              className="size-3 rounded-sm
                             border border-line
                             bg-surface"
            />
            Planned
          </span>

          <span className="flex items-center gap-1">
            <span
              className="size-3 rounded-sm
                             border border-line
                             bg-apricot"
            />
            Outgoing / written
          </span>

          <span className="flex items-center gap-1">
            <span
              className="size-3 rounded-sm
                             border border-line
                             bg-sage"
            />
            Final result verified
          </span>
        </div>
      </section>

      {/* Client-side writing progress */}
      {scenario.streaming && (
        <section className="mt-5">
          <div
            className="mb-2 flex
                          justify-between
                          gap-2 text-xs"
          >
            <span>Client writes completed</span>

            <span className="font-bold tabular-nums">
              {messagesWritten}/{plannedMessages}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Client-side write progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-4 overflow-hidden
                       rounded-sm border
                       border-line bg-surface"
          >
            <div
              style={{ width: `${progress}%` }}
              className="h-full bg-apricot
                         transition-all duration-100
                         motion-reduce:transition-none"
            />
          </div>

          <p className="mt-2 text-xs text-muted">
            {formatBytes(payloadWritten)}
            {" / "}
            {formatBytes(dataBytes)}
          </p>
        </section>
      )}

      {/* Final response */}
      <div
        className="mt-5 rounded-lg
                      border border-line
                      bg-surface p-4 text-center"
      >
        <p className="text-xs font-bold text-muted">SERVER RESPONSE</p>

        <p
          className={`mt-2 text-sm font-bold ${
            rejected
              ? "text-red-800"
              : verified
                ? "text-sage-dark"
                : "text-muted"
          }`}
        >
          {frame?.grpcStatus
            ? frame.grpcStatus === "OK"
              ? "UploadResult × 1"
              : `gRPC status: ${frame.grpcStatus}`
            : "Waiting for final result"}
        </p>
      </div>
    </div>
  );
}
