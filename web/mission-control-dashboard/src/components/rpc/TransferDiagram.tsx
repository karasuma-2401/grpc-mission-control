import {
  formatBytes,
  MiB,
  type TransferFrame,
  type TransferScenario,
} from "../../api/transfer";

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
      <div
        className="grid items-center gap-3
                      sm:grid-cols-[1fr_auto_1fr]"
      >
        <div
          className="rounded-lg border border-ink
                        bg-surface p-4 text-center
                        shadow-hard"
        >
          <p className="font-bold">DemoHost</p>

          <p className="mt-1 text-xs text-muted">gRPC Client</p>

          <div
            className="mt-3 rounded-md
                          border border-line
                          bg-apricot p-3"
          >
            <p className="text-xs">Source payload</p>

            <p className="mt-1 text-xl font-bold">{formatBytes(dataBytes)}</p>
          </div>
        </div>

        <div className="px-2 text-center">
          <p className="text-xs text-muted">
            {scenario.streaming ? "stream DataChunk" : "Unary request"}
          </p>

          <p
            className="my-1 text-3xl
                        font-bold text-amber-800"
          >
            →
          </p>

          <p className="text-xs text-muted">Native gRPC</p>
        </div>

        <div
          className="rounded-lg border border-ink
                        bg-lavender p-4 text-center
                        shadow-hard"
        >
          <p className="font-bold">DemoService</p>

          <p className="mt-1 text-xs text-muted">gRPC Server</p>

          <div
            className="mt-3 rounded-md
                          border border-line
                          bg-surface p-3"
          >
            <p className="text-xs">Receive limit</p>

            <p className="mt-1 text-xl font-bold">{formatBytes(serverLimit)}</p>

            <p className="text-xs text-muted">Per message</p>
          </div>
        </div>
      </div>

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
