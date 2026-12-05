import { useState } from "react";

import { transferScenarios, type TransferMode } from "./api/transfer";
import { useTransfer } from "./hooks/useTransfer";
import { useI18n } from "./i18n/useI18n";
import type { TranslationKey } from "./i18n/messages";

import TransferDiagram from "./components/rpc/TransferDiagram";
import Button from "./components/ui/Button";
import LabIntro from "./components/ui/LabIntro";
import Panel from "./components/ui/Panel";
import TechnicalDetails from "./components/ui/TechnicalDetails";
import LessonSteps from "./components/learning/LessonSteps";

type DataTransferLabProps = {
  initialMode?: TransferMode;
};

const phaseLabelKeys: Record<string, TranslationKey> = {
  idle: "transfer.phase.idle",
  connecting: "transfer.phase.connecting",
  running: "transfer.phase.running",
  finished: "transfer.phase.finished",
  cancelled: "transfer.phase.cancelled",
  error: "transfer.phase.error",
};

export default function DataTransferLab({
  initialMode = "oversized-unary",
}: DataTransferLabProps) {
  const { t, pick, formatBytes, formatNumber, formatTransferStage } = useI18n();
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
      id: "payload",
      label: t("transfer.metric.payload"),
      value: formatBytes(frame?.dataBytes ?? scenario.dataBytes),
    },
    {
      id: "chunk",
      label: t("transfer.metric.chunk"),
      value: formatBytes(frame?.chunkBytes ?? scenario.chunkBytes),
    },
    {
      id: "planned",
      label: t("transfer.metric.planned"),
      value: formatNumber(frame?.plannedMessages ?? scenario.plannedMessages),
    },
    {
      id: "last-size",
      label: t("transfer.metric.lastSize"),
      value:
        frame?.lastMessageBytes != null
          ? `${formatNumber(frame.lastMessageBytes)} B`
          : "—",
    },
  ];

  const statusSummary =
    frame?.grpcStatus === "OK"
      ? t("transfer.statusSummary.ok")
      : frame?.grpcStatus === "ResourceExhausted"
        ? t("transfer.statusSummary.resourceExhausted")
        : null;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* Main experiment workspace */}
      <div className="min-w-0 space-y-5">
        <Panel>
          <LabIntro
            chapter={
              initialMode === "chunked"
                ? t("nav.group.comm")
                : t("nav.group.exp")
            }
            title={
              initialMode === "chunked"
                ? t("transfer.title.client")
                : t("transfer.title.lab")
            }
            description={t("transfer.description")}
          />

          {/* Experiment selection */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {transferScenarios.map((item) => {
              const selected = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={transfer.active}
                  aria-pressed={selected}
                  onClick={() => selectMode(item.id)}
                  className={`rounded-lg border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                    selected
                      ? "border-ink bg-sage text-on-sage shadow-hard"
                      : "border-line bg-paper text-ink hover:border-control-border hover:bg-lavender hover:text-on-lavender"
                  }`}
                >
                  <p className="text-sm font-bold">{pick(item.title)}</p>

                  <p className="mt-2 text-xs leading-5 opacity-90">
                    {pick(item.description)}
                  </p>

                  <p
                    className={`mt-3 font-mono text-xs ${
                      selected ? "text-on-sage/80" : "text-muted"
                    }`}
                  >
                    {t("transfer.plannedCount", {
                      count: formatNumber(item.plannedMessages),
                    })}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Data transfer illustration */}
          <div className="my-6">
            <TransferDiagram
              scenario={scenario}
              frame={frame}
              phase={transfer.phase}
              active={transfer.active}
            />
          </div>

          {/* Experiment controls */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={transfer.active}
              onClick={() => {
                void transfer.runExperiment(mode);
              }}
            >
              {transfer.active ? t("common.running") : t("transfer.run")}
            </Button>

            <Button
              variant="danger"
              disabled={!transfer.active}
              onClick={transfer.cancel}
            >
              {t("common.cancel")}
            </Button>

            <Button
              variant="secondary"
              disabled={transfer.active}
              onClick={transfer.clearView}
            >
              {t("common.clear")}
            </Button>

            <span role="status" className="text-xs font-semibold text-muted">
              {t(phaseLabelKeys[transfer.phase] ?? "transfer.phase.idle")}
            </span>
          </div>

          {frame && (
            <p className="mt-3 text-xs text-muted">
              {!transfer.active &&
              (transfer.phase === "cancelled" || transfer.phase === "error") &&
              !frame.grpcStatus
                ? t("transfer.stageStoppedLabel", {
                    stage: formatTransferStage(frame.phase),
                  })
                : t("transfer.stageLabel", {
                    stage: formatTransferStage(frame.phase),
                  })}
            </p>
          )}

          {/* SignalR / unexpected execution error */}
          {transfer.error && (
            <div
              role="alert"
              className="mt-4 wrap-break-words rounded-lg border border-danger-border bg-rose p-4 text-sm text-on-rose"
            >
              <p className="font-bold">{t("transfer.errorTitle")}</p>
              <TechnicalDetails detail={transfer.error} />
            </div>
          )}

          {/* Actual gRPC outcome */}
          {frame?.grpcStatus && (
            <section
              className={`mt-5 rounded-lg border p-4 ${
                frame.verified === true
                  ? "border-response bg-sage-soft text-ink"
                  : "border-danger-border bg-rose text-on-rose"
              }`}
            >
              <p className="font-mono text-xs font-bold">
                {t("transfer.actualStatus")}
              </p>

              <p className="mt-2 wrap-break-words font-mono text-xl font-bold">
                {frame.grpcStatus}
              </p>

              {statusSummary && (
                <p className="mt-2 text-sm leading-6">{statusSummary}</p>
              )}

              {frame.detail && <TechnicalDetails detail={frame.detail} />}

              <p className="mt-3 text-xs font-medium">
                {t("transfer.prediction")}{" "}
                {frame.grpcStatus === scenario.expectedStatus &&
                (frame.grpcStatus !== "OK" || frame.verified === true)
                  ? t("transfer.predictionMatched")
                  : t("transfer.predictionUnexpected")}
              </p>
            </section>
          )}
        </Panel>

        {/* Source and server data comparison */}
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{t("transfer.integrityTitle")}</h3>

            <span className="rounded-sm border border-line bg-lavender px-2 py-1 font-mono text-xs font-semibold text-on-lavender">
              SHA-256
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-paper p-4">
              <p className="font-mono text-xs font-bold text-muted">
                {t("transfer.sourceData")}
              </p>

              <p className="mt-3 font-mono text-xl font-bold tabular-nums">
                {formatBytes(frame?.dataBytes ?? scenario.dataBytes)}
              </p>

              <p className="mt-3 break-all font-mono text-xs leading-5 text-muted">
                {frame?.expectedSha256 ?? t("transfer.hashPending")}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-paper p-4">
              <p className="font-mono text-xs font-bold text-muted">
                {t("transfer.serverResult")}
              </p>

              <p className="mt-3 font-mono text-xl font-bold tabular-nums">
                {result ? formatBytes(result.bytesReceived) : "—"}
              </p>

              <p className="mt-2 text-xs text-muted">
                {t("transfer.messagesReceived")}:{" "}
                {result ? formatNumber(result.messagesReceived) : "—"}
              </p>

              <p className="mt-3 break-all font-mono text-xs leading-5 text-muted">
                {result?.sha256 ?? t("transfer.noResult")}
              </p>
            </div>
          </div>

          {frame?.verified != null && (
            <div
              className={`mt-4 rounded-lg border p-3 text-sm font-bold ${
                frame.verified
                  ? "border-response bg-sage text-on-sage"
                  : "border-danger-border bg-rose text-on-rose"
              }`}
            >
              {frame.verified
                ? t("transfer.verifiedOk")
                : t("transfer.verifiedFail")}
            </div>
          )}
        </Panel>

        {/* Results from actual runs */}
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{t("transfer.resultsTitle")}</h3>

            <Button
              variant="secondary"
              disabled={transfer.active}
              onClick={transfer.clearHistory}
            >
              {t("transfer.clearResults")}
            </Button>
          </div>

          <p className="mt-2 text-xs text-muted">
            {t("transfer.resultsSubtitle")}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="p-2">{t("transfer.col.experiment")}</th>
                  <th className="p-2">{t("transfer.col.status")}</th>
                  <th className="p-2">{t("transfer.col.received")}</th>
                  <th className="p-2">{t("transfer.col.verified")}</th>
                </tr>
              </thead>

              <tbody>
                {transferScenarios.map((item) => {
                  const recorded = transfer.history[item.id];

                  return (
                    <tr key={item.id} className="border-b border-line/60">
                      <td className="p-2 font-bold">{pick(item.title)}</td>

                      <td
                        className={`p-2 font-mono font-semibold ${
                          recorded?.grpcStatus === "OK"
                            ? "text-response-text"
                            : recorded
                              ? "text-danger-text"
                              : "text-muted"
                        }`}
                      >
                        {recorded?.grpcStatus ?? t("common.notRun")}
                      </td>

                      <td className="p-2 font-mono tabular-nums">
                        {recorded?.result
                          ? formatBytes(recorded.result.bytesReceived)
                          : "—"}
                      </td>

                      <td className="p-2">
                        {recorded?.verified === true
                          ? t("common.yes")
                          : recorded?.verified === false
                            ? t("common.no")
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
              className={`mt-4 rounded-lg border border-line p-4 ${
                comparisonPassed ? "bg-sage-soft" : "bg-paper"
              }`}
            >
              <p className="font-mono text-xs font-bold">
                {t("transfer.compareTitle")}
              </p>

              <p className="mt-2 text-sm leading-6">
                {t("transfer.compareHash")}{" "}
                <strong>
                  {sameSourceData
                    ? t("transfer.compareSame")
                    : t("transfer.compareDiff")}
                </strong>
              </p>

              {comparisonPassed && (
                <p className="mt-2 text-sm font-bold text-response-text">
                  {t("transfer.compareConclusion")}
                </p>
              )}
            </div>
          )}
        </Panel>

        <LessonSteps
          key={scenario.streaming ? "client" : "transfer"}
          kind={scenario.streaming ? "client" : "transfer"}
        />
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("transfer.metricsTitle")}
          </h3>

          <dl className="mt-4 space-y-3">
            {metrics.map((metric) => (
              <div
                key={metric.id}
                className="rounded-lg border border-line bg-paper p-3"
              >
                <dt className="text-xs text-muted">{metric.label}</dt>
                <dd className="mt-2 wrap-break-words font-mono text-lg font-bold tabular-nums">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("transfer.metric.lastSizeNote")}
          </p>

          <p className="mt-3 break-all font-mono text-xs text-muted">
            {t("transfer.transferId")}: {frame?.transferId ?? "—"}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.protobufContract")}
          </h3>

          <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-paper p-3 font-mono text-xs leading-6 text-ink">
            <code>
              {scenario.streaming ? (
                <>
                  {"rpc UploadChunks (\n  "}
                  <span className="rounded-sm bg-apricot px-1 font-bold text-on-apricot">
                    stream
                  </span>
                  {" DataChunk\n) returns (\n  UploadResult\n);"}
                </>
              ) : (
                "rpc UploadUnary (\n  UploadUnaryRequest\n) returns (\n  UploadResult\n);"
              )}
            </code>
          </pre>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("transfer.limitTitle")}
          </h3>

          <p className="mt-4 text-sm leading-6 text-muted">
            {t("transfer.limitBody")}
          </p>

          <div className="mt-4 rounded-lg border border-line bg-lavender p-3 text-on-lavender">
            <p className="font-mono text-xs font-bold">
              {t("transfer.thinkTitle")}
            </p>

            <p className="mt-2 text-xs leading-5">{t("transfer.thinkBody")}</p>
          </div>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("transfer.clientStreamTitle")}
          </h3>

          <p className="mt-3 text-sm leading-6 text-muted">
            {t("transfer.clientStreamBody1")}
          </p>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("transfer.clientStreamBody2")}
          </p>
        </Panel>
      </aside>
    </div>
  );
}
