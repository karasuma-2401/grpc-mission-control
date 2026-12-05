import { useState } from "react";

import {
  formatBytes,
  transferScenarios,
  type TransferMode,
} from "./api/transfer";

import { useTransfer } from "./hooks/useTransfer";

import TransferDiagram from "./components/rpc/TransferDiagram";

type DataTransferLabProps = {
  initialMode?: TransferMode;
};

const panelClass =
  "rounded-panel border border-line " + "bg-surface p-5 shadow-paper";

const primaryButton =
  "rounded-lg border border-ink bg-sage " +
  "px-4 py-2.5 text-sm font-bold shadow-hard " +
  "transition-all hover:-translate-y-0.5 " +
  "active:translate-y-[3px] active:shadow-none " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "rounded-lg border border-ink bg-paper " +
  "px-4 py-2.5 text-sm font-medium " +
  "hover:bg-lavender disabled:opacity-50";

const phaseLabels = {
  idle: "Ready",
  connecting: "Connecting...",
  running: "Running experiment",
  finished: "Experiment finished",
  cancelled: "Cancelled",
  error: "Connection / execution error",
};

export default function DataTransferLab({
  initialMode = "oversized-unary",
}: DataTransferLabProps) {
  const [mode, setMode] = useState<TransferMode>(initialMode);

  const transfer = useTransfer();

  const scenario =
    transferScenarios.find((item) => item.id === mode) ?? transferScenarios[0];

  const frame = transfer.frame;

  const result = frame?.result;

  const failedUnary = transfer.history["oversized-unary"];

  const chunkedResult = transfer.history["chunked"];

  const sameSourceData =
    failedUnary && chunkedResult
      ? failedUnary.expectedSha256 === chunkedResult.expectedSha256
      : null;

  const comparisonPassed =
    sameSourceData === true &&
    failedUnary?.grpcStatus === "ResourceExhausted" &&
    chunkedResult?.verified === true;

  function selectMode(nextMode: TransferMode) {
    if (transfer.active) return;

    setMode(nextMode);

    transfer.clearView();
  }

  const metrics = [
    {
      label: "Data payload",
      value: formatBytes(frame?.dataBytes ?? scenario.dataBytes),
    },
    {
      label: "Chunk payload",
      value: formatBytes(frame?.chunkBytes ?? scenario.chunkBytes),
    },
    {
      label: "Planned messages",
      value: frame?.plannedMessages ?? scenario.plannedMessages,
    },
    {
      label: "Last attempted message",
      value:
        frame?.lastMessageBytes != null
          ? `${frame.lastMessageBytes.toLocaleString()} B`
          : "—",
    },
  ];

  return (
    <div
      className="grid gap-5
                    xl:grid-cols-[minmax(0,1fr)_300px]"
    >
      {/* Main experiment workspace */}
      <div className="min-w-0 space-y-5">
        <section className={panelClass}>
          <p className="text-xs font-bold text-muted">
            04. Experiments / Data Transfer
          </p>

          <h2 className="mt-2 text-3xl font-bold">Data Transfer Lab</h2>

          <p
            className="mt-2 text-sm
                        leading-6 text-muted"
          >
            Cùng một dữ liệu, nhiều cách truyền khác nhau. Khám phá giới hạn
            gRPC message và Client Streaming.
          </p>

          {/* Experiment selection */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {transferScenarios.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={transfer.active}
                aria-pressed={mode === item.id}
                onClick={() => selectMode(item.id)}
                className={`rounded-lg border
                            p-4 text-left
                            transition-colors
                            disabled:cursor-not-allowed
                            disabled:opacity-70 ${
                              mode === item.id
                                ? "border-ink bg-sage shadow-hard"
                                : "border-line bg-paper hover:bg-lavender"
                            }`}
              >
                <p className="text-sm font-bold">{item.title}</p>

                <p className="mt-2 text-xs leading-5">{item.description}</p>

                <p className="mt-3 text-xs text-muted">
                  {item.plannedMessages} message(s)
                </p>
              </button>
            ))}
          </div>

          {/* Data transfer illustration */}
          <div className="my-6">
            <TransferDiagram scenario={scenario} frame={frame} />
          </div>

          {/* Experiment controls */}
          <div
            className="flex flex-wrap
                          items-center gap-3"
          >
            <button
              type="button"
              className={primaryButton}
              disabled={transfer.active}
              onClick={() => {
                void transfer.runExperiment(mode);
              }}
            >
              {transfer.active ? "Running..." : "Run Experiment"}
            </button>

            <button
              type="button"
              className="rounded-lg border
                         border-red-700 bg-rose
                         px-4 py-2.5 text-sm
                         disabled:opacity-50"
              disabled={!transfer.active}
              onClick={transfer.cancel}
            >
              Cancel
            </button>

            <button
              type="button"
              className={secondaryButton}
              disabled={transfer.active}
              onClick={transfer.clearView}
            >
              Clear
            </button>

            <span role="status" className="text-xs font-semibold text-muted">
              {phaseLabels[transfer.phase]}
            </span>
          </div>

          {frame && (
            <p className="mt-3 text-xs text-muted">
              Transfer stage: {frame.phase}
            </p>
          )}

          {/* SignalR / unexpected execution error */}
          {transfer.error && (
            <div
              role="alert"
              className="mt-4 wrap-break-words rounded-lg
                         border border-red-700
                         bg-rose p-4 text-sm"
            >
              {transfer.error}
            </div>
          )}

          {/* Actual gRPC outcome */}
          {frame?.grpcStatus && (
            <section
              className={`mt-5 rounded-lg border p-4 ${
                frame.verified === true
                  ? "border-sage-dark bg-sage/40"
                  : "border-red-700 bg-rose"
              }`}
            >
              <p className="text-xs font-bold">ACTUAL gRPC STATUS</p>

              <p
                className="mt-2 wrap-break-words
                            text-xl font-bold"
              >
                {frame.grpcStatus}
              </p>

              <p className="mt-2 text-sm leading-6">{frame.detail}</p>

              <p className="mt-3 text-xs">
                Experiment prediction:{" "}
                {frame.grpcStatus === scenario.expectedStatus &&
                (frame.grpcStatus !== "OK" || frame.verified === true)
                  ? "Matched"
                  : "Unexpected result"}
              </p>
            </section>
          )}
        </section>

        {/* Source and server data comparison */}
        <section className={panelClass}>
          <div
            className="flex flex-wrap
                          items-center
                          justify-between gap-2"
          >
            <h3 className="font-bold">Data Integrity</h3>

            <span
              className="rounded-sm
                             border border-line
                             bg-lavender
                             px-2 py-1 text-xs"
            >
              SHA-256
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div
              className="rounded-lg border
                            border-line bg-paper p-4"
            >
              <p className="text-xs font-bold">SOURCE DATA</p>

              <p className="mt-3 text-xl font-bold">
                {formatBytes(frame?.dataBytes ?? scenario.dataBytes)}
              </p>

              <p
                className="mt-3 break-all
                            text-xs leading-5 text-muted"
              >
                {frame?.expectedSha256 ??
                  "Hash will be calculated when running."}
              </p>
            </div>

            <div
              className="rounded-lg border
                            border-line bg-paper p-4"
            >
              <p className="text-xs font-bold">SERVER RESULT</p>

              <p className="mt-3 text-xl font-bold">
                {result ? formatBytes(result.bytesReceived) : "—"}
              </p>

              <p className="mt-2 text-xs text-muted">
                Messages received: {result?.messagesReceived ?? "—"}
              </p>

              <p
                className="mt-3 break-all
                            text-xs leading-5 text-muted"
              >
                {result?.sha256 ?? "No final UploadResult."}
              </p>
            </div>
          </div>

          {frame?.verified != null && (
            <div
              className={`mt-4 rounded-lg border p-3
                          text-sm font-bold ${
                            frame.verified
                              ? "border-sage-dark bg-sage"
                              : "border-red-700 bg-rose"
                          }`}
            >
              {frame.verified
                ? "VERIFIED — Bytes, message count and SHA-256 match."
                : "VERIFICATION FAILED — Data mismatch."}
            </div>
          )}
        </section>

        {/* Results from actual runs */}
        <section className={panelClass}>
          <div
            className="flex flex-wrap
                          items-center
                          justify-between gap-2"
          >
            <h3 className="font-bold">Experiment Results</h3>

            <button
              type="button"
              className={secondaryButton}
              disabled={transfer.active}
              onClick={transfer.clearHistory}
            >
              Clear Results
            </button>
          </div>

          <p className="mt-2 text-xs text-muted">
            Latest completed result for each experiment.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead
                className="border-b
                                border-line text-muted"
              >
                <tr>
                  <th className="p-2">Experiment</th>
                  <th className="p-2">gRPC Status</th>
                  <th className="p-2">Received</th>
                  <th className="p-2">Verified</th>
                </tr>
              </thead>

              <tbody>
                {transferScenarios.map((item) => {
                  const recorded = transfer.history[item.id];

                  return (
                    <tr key={item.id} className="border-b border-line/60">
                      <td className="p-2 font-bold">{item.title}</td>

                      <td
                        className={`p-2 ${
                          recorded?.grpcStatus === "OK"
                            ? "text-sage-dark"
                            : recorded
                              ? "text-red-800"
                              : "text-muted"
                        }`}
                      >
                        {recorded?.grpcStatus ?? "Not run"}
                      </td>

                      <td className="p-2">
                        {recorded?.result
                          ? formatBytes(recorded.result.bytesReceived)
                          : "—"}
                      </td>

                      <td className="p-2">
                        {recorded?.verified === true
                          ? "Yes"
                          : recorded?.verified === false
                            ? "No"
                            : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Compare failed unary and successful streaming */}
          {sameSourceData !== null && (
            <div
              className={`mt-4 rounded-lg
                          border border-line p-4 ${
                            comparisonPassed ? "bg-sage/40" : "bg-paper"
                          }`}
            >
              <p className="text-xs font-bold">UNARY VS CHUNKED STREAMING</p>

              <p className="mt-2 text-sm leading-6">
                Source SHA-256: {sameSourceData ? "Identical" : "Different"}
              </p>

              {comparisonPassed && (
                <p
                  className="mt-2 text-sm
                              font-bold text-sage-dark"
                >
                  Same data. Different transfer strategy. Upload succeeded with
                  smaller messages.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <section className={panelClass}>
          <h3 className="text-xs font-bold">TRANSFER METRICS</h3>

          <dl className="mt-4 space-y-3">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-lg border
                           border-line bg-paper p-3"
              >
                <dt className="text-xs text-muted">{metric.label}</dt>

                <dd
                  className="mt-2 wrap-break-words
                               text-lg font-bold"
                >
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-3 text-xs leading-5 text-muted">
            Last attempted message size is the serialized Protobuf size, not
            total network traffic.
          </p>

          <p className="mt-3 break-all text-xs text-muted">
            Transfer ID: {frame?.transferId ?? "—"}
          </p>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">PROTOBUF CONTRACT</h3>

          <pre
            className="mt-4 overflow-x-auto
                          rounded-lg border border-line
                          bg-paper p-3 text-xs leading-6"
          >
            <code>
              {scenario.streaming ? (
                <>
                  {"rpc UploadChunks (\n  "}

                  <span
                    className="rounded-sm
                                   bg-apricot
                                   font-bold"
                  >
                    stream
                  </span>

                  {" DataChunk\n) returns (\n"}
                  {"  UploadResult\n);"}
                </>
              ) : (
                "rpc UploadUnary (\n" +
                "  UploadUnaryRequest\n" +
                ") returns (\n" +
                "  UploadResult\n);"
              )}
            </code>
          </pre>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">MESSAGE SIZE LIMIT</h3>

          <p className="mt-4 text-sm leading-6 text-muted">
            Giới hạn nhận được áp dụng cho từng gRPC message, không phải toàn bộ
            stream.
          </p>

          <div
            className="mt-4 rounded-lg border
                          border-line bg-lavender p-3"
          >
            <p className="text-xs font-bold">THINK BEFORE YOU RUN</p>

            <p className="mt-2 text-sm leading-6">
              Nếu một chunk vẫn chứa 8 MiB dữ liệu, liệu chuyển sang Streaming
              có giúp tránh ResourceExhausted không?
            </p>
          </div>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">CLIENT STREAMING</h3>

          <p className="mt-3 text-sm leading-6 text-muted">
            Client ghi nhiều request message. Sau CompleteAsync(), server trả về
            một kết quả tổng hợp.
          </p>

          <p className="mt-3 text-xs leading-5 text-muted">
            Progress là thông tin quan sát tại client, không phải ACK từ server.
          </p>
        </section>
      </aside>
    </div>
  );
}
