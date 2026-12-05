import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Archive,
  Download,
  LoaderCircle,
  Play,
  Radio,
  Upload,
} from "lucide-react";

import {
  exportBenchmarkCsv,
  exportBenchmarkJson,
  type BenchmarkReport,
  type DatasetSize,
} from "./api/benchmark";
import {
  MAX_BENCHMARK_IMPORT_BYTES,
  parseAndValidateBenchmarkJson,
  type BenchmarkValidationErrorCode,
} from "./api/benchmarkValidation";
import { useBenchmark } from "./hooks/useBenchmark";
import { useI18n } from "./i18n/useI18n";
import type { TranslationKey } from "./i18n/messages";

import MetricComparison from "./components/benchmark/MetricComparison";
import LatencyExplorer from "./components/benchmark/LatencyExplorer";
import Button from "./components/ui/Button";
import LabIntro from "./components/ui/LabIntro";
import Panel from "./components/ui/Panel";
import TechnicalDetails from "./components/ui/TechnicalDetails";

const datasetSizes: DatasetSize[] = [100, 1000, 10000];

type SourceMode = "live" | "recorded";

type BundledManifestEntry = {
  id: string;
  recordCount: DatasetSize;
  runId: string;
  startedAtUtc: string;
  file: string;
  repoSourcePath: string;
};

type BundledManifest = {
  campaignId: string;
  selectionRule: string;
  environment: string;
  gitCommit: string;
  entries: BundledManifestEntry[];
};

type RecordedSelection =
  | {
      kind: "bundled";
      entry: BundledManifestEntry;
      campaignId: string;
      environment: string;
      selectionRule: string;
      report: BenchmarkReport;
    }
  | {
      kind: "imported";
      fileName: string;
      report: BenchmarkReport;
    };

type RecordedError = {
  code?: BenchmarkValidationErrorCode;
  summaryKey?: TranslationKey;
  detail: string;
};

const validationErrorKeys: Record<
  BenchmarkValidationErrorCode,
  TranslationKey
> = {
  file_too_large: "perf.recorded.err.file_too_large",
  invalid_json: "perf.recorded.err.invalid_json",
  invalid_root: "perf.recorded.err.invalid_root",
  invalid_metadata: "perf.recorded.err.invalid_metadata",
  unsupported_record_count: "perf.recorded.err.unsupported_record_count",
  invalid_samples: "perf.recorded.err.invalid_samples",
  duplicate_sample: "perf.recorded.err.duplicate_sample",
  sample_inconsistency: "perf.recorded.err.sample_inconsistency",
  metrics_mismatch: "perf.recorded.err.metrics_mismatch",
  forged_valid_flag: "perf.recorded.err.forged_valid_flag",
};

export default function PerformanceLab() {
  const {
    t,
    formatNumber,
    formatDecimal,
    formatMs,
    formatRate,
    formatBytes,
    formatDateTime,
  } = useI18n();

  const [sourceMode, setSourceMode] = useState<SourceMode>("live");
  const [count, setCount] = useState<DatasetSize>(1000);

  // Live hook stays mounted & isolated so switching Live <-> Recorded never loses the live report.
  const benchmark = useBenchmark();

  // Recorded fallback state (never auto-switched from Live, never triggers backend calls).
  const [manifest, setManifest] = useState<BundledManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [recordedSelection, setRecordedSelection] =
    useState<RecordedSelection | null>(null);
  const [recordedLoading, setRecordedLoading] = useState(false);
  const [recordedError, setRecordedError] = useState<RecordedError | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadSeqRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetch("/recorded-benchmarks/manifest.json", { cache: "no-store" })
      .then(async (resp) => {
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        return (await resp.json()) as BundledManifest;
      })
      .then((data) => {
        if (!active) return;
        if (data && Array.isArray(data.entries)) {
          setManifest(data);
          setManifestError(null);
        } else {
          setManifestError("Invalid bundled manifest format.");
        }
      })
      .catch((error) => {
        if (!active) return;
        setManifestError(
          error instanceof Error ? error.message : String(error),
        );
      });
    return () => {
      active = false;
    };
  }, []);

  async function selectBundledEntry(entry: BundledManifestEntry) {
    if (!manifest) return;
    const seq = ++loadSeqRef.current;
    setRecordedLoading(true);
    setRecordedError(null);

    try {
      const resp = await fetch(entry.file, { cache: "no-store" });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} while loading ${entry.file}`);
      }
      const rawText = await resp.text();
      if (loadSeqRef.current !== seq) return;

      const parsed = parseAndValidateBenchmarkJson(rawText);
      if (!parsed.ok) {
        setRecordedSelection(null);
        setRecordedError({ code: parsed.code, detail: parsed.detail });
        return;
      }

      setRecordedSelection({
        kind: "bundled",
        entry,
        campaignId: manifest.campaignId,
        environment: manifest.environment,
        selectionRule: manifest.selectionRule,
        report: parsed.report,
      });
    } catch (error) {
      if (loadSeqRef.current !== seq) return;
      setRecordedSelection(null);
      setRecordedError({
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      if (loadSeqRef.current === seq) {
        setRecordedLoading(false);
      }
    }
  }

  async function handleFileImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset input so selecting the same file twice still fires onChange.
    event.target.value = "";
    if (!file) return;

    const seq = ++loadSeqRef.current;
    setRecordedError(null);

    // Enforce size ceiling BEFORE reading/parsing.
    if (file.size > MAX_BENCHMARK_IMPORT_BYTES) {
      setRecordedSelection(null);
      setRecordedError({
        code: "file_too_large",
        detail: `${file.name}: ${file.size} bytes > ${MAX_BENCHMARK_IMPORT_BYTES} bytes.`,
      });
      return;
    }

    setRecordedLoading(true);
    try {
      const rawText = await file.text();
      if (loadSeqRef.current !== seq) return;

      const parsed = parseAndValidateBenchmarkJson(rawText, file.size);
      if (!parsed.ok) {
        setRecordedSelection(null);
        setRecordedError({ code: parsed.code, detail: parsed.detail });
        return;
      }

      setRecordedSelection({
        kind: "imported",
        fileName: file.name,
        report: parsed.report,
      });
    } catch (error) {
      if (loadSeqRef.current !== seq) return;
      setRecordedSelection(null);
      setRecordedError({
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      if (loadSeqRef.current === seq) {
        setRecordedLoading(false);
      }
    }
  }

  const isRecorded = sourceMode === "recorded";
  const report: BenchmarkReport | null = isRecorded
    ? (recordedSelection?.report ?? null)
    : benchmark.report;

  const activeCount = report?.recordCount ?? count;
  const rest = report?.rest;
  const grpc = report?.grpc;

  const restBytes = rest?.responseBytes ?? null;
  const grpcBytes = grpc?.responseBytes ?? null;

  const sizeDifference =
    restBytes !== null && grpcBytes !== null && restBytes > 0
      ? ((restBytes - grpcBytes) / restBytes) * 100
      : null;

  const errors = report?.samples.filter((sample) => !sample.success) ?? [];

  const configCards = [
    { id: "transport", label: t("perf.config.transport"), value: "HTTP/2" },
    { id: "security", label: t("perf.config.security"), value: "TLS" },
    {
      id: "concurrency",
      label: t("perf.config.concurrency"),
      value: formatNumber(report?.concurrency ?? 1),
    },
    {
      id: "rounds",
      label: t("perf.config.rounds"),
      value: formatNumber(report?.rounds ?? 4),
    },
    {
      id: "samples",
      label: t("perf.config.samples"),
      value: formatNumber(
        report ? report.rounds * report.requestsPerRound : 100,
      ),
    },
    {
      id: "compression",
      label: t("perf.config.compression"),
      value: t("perf.config.off"),
    },
  ];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* Main workspace */}
      <div className="min-w-0 space-y-5">
        {/* Benchmark controls */}
        <Panel>
          <LabIntro
            chapter={t("nav.group.exp")}
            title={t("perf.title")}
            description={t("perf.description")}
          />

          {/* Explicit Live vs Recorded mode switcher */}
          <div className="mt-6">
            <p className="font-mono text-xs font-bold text-muted">
              {t("perf.mode.label")}
            </p>

            <div
              role="group"
              aria-label={t("perf.mode.label")}
              className="mt-2.5 grid gap-2 sm:grid-cols-2"
            >
              <button
                type="button"
                disabled={benchmark.active}
                aria-pressed={sourceMode === "live"}
                onClick={() => setSourceMode("live")}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  sourceMode === "live"
                    ? "border-ink bg-sage text-on-sage shadow-hard"
                    : "border-line bg-paper text-ink hover:border-control-border hover:bg-lavender hover:text-on-lavender"
                }`}
              >
                <Radio size={16} aria-hidden="true" />
                <span>{t("perf.mode.live")}</span>
              </button>

              <button
                type="button"
                disabled={benchmark.active}
                aria-pressed={sourceMode === "recorded"}
                onClick={() => setSourceMode("recorded")}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  sourceMode === "recorded"
                    ? "border-ink bg-apricot text-on-apricot shadow-hard"
                    : "border-line bg-paper text-ink hover:border-control-border hover:bg-lavender hover:text-on-lavender"
                }`}
              >
                <Archive size={16} aria-hidden="true" />
                <span>{t("perf.mode.recorded")}</span>
              </button>
            </div>

            {benchmark.active && (
              <p className="mt-2 text-xs text-muted">
                {t("perf.mode.disabledHint")}
              </p>
            )}
          </div>

          {sourceMode === "live" ? (
            <>
              <p className="mt-6 font-mono text-xs font-bold text-muted">
                {t("perf.datasetSize")}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-3">
                {datasetSizes.map((size) => {
                  const selected = count === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={benchmark.active}
                      aria-pressed={selected}
                      onClick={() => {
                        setCount(size);
                        benchmark.clear();
                      }}
                      className={`rounded-lg border px-3 py-4 text-center text-sm font-bold transition-colors disabled:opacity-60 ${
                        selected
                          ? "border-ink bg-sage text-on-sage shadow-hard"
                          : "border-line bg-paper text-ink hover:border-control-border hover:bg-lavender hover:text-on-lavender"
                      }`}
                    >
                      <span className="font-mono tabular-nums">
                        {formatNumber(size)}
                      </span>

                      <span className="mt-1 block text-xs font-normal opacity-85">
                        {t("perf.records")}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Benchmark configuration */}
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {configCards.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-line bg-paper p-3"
                  >
                    <p className="text-xs text-muted">{item.label}</p>
                    <p className="mt-2 font-mono font-bold">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Live actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  disabled={benchmark.active}
                  onClick={() => {
                    void benchmark.start(count);
                  }}
                >
                  {benchmark.active ? (
                    <LoaderCircle
                      size={18}
                      aria-hidden="true"
                      className="motion-safe:animate-spin"
                    />
                  ) : (
                    <Play size={18} aria-hidden="true" />
                  )}

                  {benchmark.active ? t("common.running") : t("perf.run")}
                </Button>

                <Button
                  variant="danger"
                  disabled={!benchmark.active}
                  onClick={benchmark.cancel}
                >
                  {t("common.cancel")}
                </Button>

                <Button
                  variant="secondary"
                  disabled={benchmark.active}
                  onClick={benchmark.clear}
                >
                  {t("common.clear")}
                </Button>
              </div>

              <div role="status" className="mt-4 text-xs text-muted">
                {benchmark.active
                  ? t("perf.status.running")
                  : benchmark.phase === "cancelled"
                    ? t("perf.status.cancelled")
                    : benchmark.phase === "completed"
                      ? t("perf.status.completed")
                      : t("perf.status.idle")}
              </div>

              {benchmark.error && (
                <div
                  role="alert"
                  className="mt-4 wrap-break-words rounded-lg border border-danger-border bg-rose p-4 text-sm text-on-rose"
                >
                  <p className="font-bold">{t("perf.errorTitle")}</p>
                  <TechnicalDetails detail={benchmark.error} />
                </div>
              )}
            </>
          ) : (
            /* Recorded Fallback Controls */
            <div className="mt-6 space-y-4">
              <div>
                <p className="font-mono text-xs font-bold text-muted">
                  {t("perf.recorded.bundledTitle")}
                </p>
                <p className="mt-1.5 text-xs leading-5 text-muted">
                  {t("perf.recorded.bundledHint")}
                </p>

                {manifest && manifest.entries.length > 0 ? (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {manifest.entries.map((entry) => {
                      const selected =
                        recordedSelection?.kind === "bundled" &&
                        recordedSelection.entry.id === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          disabled={recordedLoading}
                          aria-pressed={selected}
                          onClick={() => {
                            void selectBundledEntry(entry);
                          }}
                          className={`rounded-lg border px-3 py-4 text-left transition-colors disabled:opacity-60 ${
                            selected
                              ? "border-ink bg-apricot text-on-apricot shadow-hard"
                              : "border-line bg-paper text-ink hover:border-control-border hover:bg-lavender hover:text-on-lavender"
                          }`}
                        >
                          <span className="block font-mono text-sm font-bold tabular-nums">
                            {formatNumber(entry.recordCount)}{" "}
                            {t("perf.records")}
                          </span>
                          <span className="mt-1 block truncate font-mono text-[11px] opacity-80">
                            {entry.runId.slice(0, 12)}…
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : manifestError ? (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-danger-border bg-rose p-3 text-xs text-on-rose"
                  >
                    <p className="font-semibold">
                      {t("perf.recorded.manifestUnavailable")}
                    </p>
                    <TechnicalDetails detail={manifestError} />
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    void handleFileImport(e);
                  }}
                  className="sr-only"
                  aria-label={t("perf.recorded.importButton")}
                />
                <Button
                  variant="secondary"
                  disabled={recordedLoading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={16} aria-hidden="true" />
                  {t("perf.recorded.importButton")}
                </Button>

                <Button
                  variant="secondary"
                  disabled={recordedLoading || (!recordedSelection && !recordedError)}
                  onClick={() => {
                    setRecordedSelection(null);
                    setRecordedError(null);
                  }}
                >
                  {t("perf.recorded.clearRecorded")}
                </Button>

                {recordedLoading && (
                  <span role="status" className="text-xs text-muted">
                    {t("perf.recorded.loading")}
                  </span>
                )}
              </div>

              {recordedError && (
                <div
                  role="alert"
                  className="wrap-break-words rounded-lg border border-danger-border bg-rose p-4 text-sm text-on-rose"
                >
                  <p className="font-bold">
                    {t("perf.recorded.validationErrorTitle")}
                  </p>
                  {recordedError.code && (
                    <p className="mt-1.5 text-xs leading-5">
                      {t(validationErrorKeys[recordedError.code])}
                    </p>
                  )}
                  <TechnicalDetails detail={recordedError.detail} />
                </div>
              )}
            </div>
          )}
        </Panel>

        {/* Prominent RECORDED banner — always displayed above recorded results */}
        {isRecorded && recordedSelection && (
          <div
            role="note"
            className="rounded-panel border-2 border-request bg-apricot-soft p-4 text-on-apricot shadow-paper"
          >
            <p className="font-mono text-xs font-bold tracking-wider uppercase">
              {t("perf.recorded.bannerTitle")}
            </p>
            <p className="mt-2 text-sm leading-6">
              {recordedSelection.kind === "bundled"
                ? t("perf.recorded.bannerBodyBundled", {
                    campaignId: recordedSelection.campaignId,
                  })
                : t("perf.recorded.bannerBodyImported", {
                    fileName: recordedSelection.fileName,
                  })}
            </p>
            <dl className="mt-3 grid gap-2 border-t border-request/30 pt-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="opacity-75">{t("perf.info.runId")}</dt>
                <dd className="mt-0.5 break-all font-mono font-bold">
                  {recordedSelection.report.runId}
                </dd>
              </div>
              <div>
                <dt className="opacity-75">{t("perf.info.startedAt")}</dt>
                <dd className="mt-0.5 font-mono font-bold">
                  {formatDateTime(recordedSelection.report.startedAtUtc, "utc")}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="opacity-75">{t("perf.recorded.sourceLabel")}</dt>
                <dd className="mt-0.5 font-mono font-semibold">
                  {recordedSelection.kind === "bundled"
                    ? t("perf.recorded.sourceBundled", {
                        campaignId: recordedSelection.campaignId,
                      })
                    : t("perf.recorded.sourceImported", {
                        fileName: recordedSelection.fileName,
                      })}
                </dd>
              </div>
              {recordedSelection.kind === "bundled" && (
                <>
                  <div className="sm:col-span-2">
                    <dt className="opacity-75">
                      {t("perf.recorded.environmentLabel")}
                    </dt>
                    <dd className="mt-0.5 font-mono">
                      {recordedSelection.environment}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="opacity-75">
                      {t("perf.recorded.selectionRuleLabel")}
                    </dt>
                    <dd className="mt-0.5">{recordedSelection.selectionRule}</dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        )}

        {/* Summary results (shared by Live & Recorded) */}
        <Panel>
          <h3 className="font-bold">{t("perf.resultsTitle")}</h3>

          {!report ? (
            <div className="mt-4 rounded-lg border border-dashed border-line bg-paper px-4 py-12 text-center text-sm text-muted">
              {isRecorded ? t("perf.recorded.awaiting") : t("perf.awaiting")}
            </div>
          ) : (
            <>
              <p className="mt-2 text-xs text-muted">
                {t("perf.datasetSummary", {
                  count: formatNumber(report.recordCount),
                })}
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    id: "rest",
                    name: "REST / JSON",
                    metrics: report.rest,
                    color: "bg-apricot text-on-apricot",
                  },
                  {
                    id: "grpc",
                    name: "gRPC / Protobuf",
                    metrics: report.grpc,
                    color: "bg-sage text-on-sage",
                  },
                ].map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-lg border border-line p-4 ${item.color}`}
                  >
                    <p className="font-bold">{item.name}</p>

                    <p className="mt-3 font-mono text-3xl font-bold tabular-nums">
                      {formatNumber(item.metrics.successful)}/
                      {formatNumber(item.metrics.attempts)}
                    </p>

                    <p className="mt-1 text-xs">
                      {t("perf.successfulRequests")}
                    </p>

                    <p className="mt-3 text-xs">
                      {t("perf.errorsLabel", {
                        count: formatNumber(item.metrics.errors),
                      })}
                    </p>

                    <p className="mt-2 font-mono text-xs">
                      {t("perf.meanLabel", {
                        value:
                          item.metrics.meanMs !== null
                            ? formatMs(item.metrics.meanMs)
                            : "—",
                      })}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className={`mt-4 rounded-lg border p-3 text-sm font-semibold ${
                  report.valid
                    ? "border-response bg-sage-soft text-response-text"
                    : "border-danger-border bg-rose text-on-rose"
                }`}
              >
                {report.valid
                  ? t("perf.validBanner")
                  : t("perf.invalidBanner")}
              </div>

              {report.buildConfiguration === "Debug" && (
                <p className="mt-3 rounded-lg border border-request/50 bg-apricot-soft p-3 text-xs text-on-apricot">
                  {t("perf.debugWarning")}
                </p>
              )}

              {/* Export raw untouched P5/P7 report artifacts */}
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  onClick={() =>
                    exportBenchmarkJson(
                      report,
                      isRecorded ? "recorded" : "live",
                    )
                  }
                >
                  <Download size={16} aria-hidden="true" />
                  {t("perf.exportJson")}
                </Button>

                <Button
                  variant="secondary"
                  onClick={() =>
                    exportBenchmarkCsv(
                      report,
                      isRecorded ? "recorded" : "live",
                    )
                  }
                >
                  <Download size={16} aria-hidden="true" />
                  {t("perf.exportCsv")}
                </Button>
              </div>
            </>
          )}
        </Panel>

        {/* Comparative charts */}
        {report?.valid && (
          <Panel>
            <h3 className="font-bold">{t("perf.measuredComparison")}</h3>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <MetricComparison
                title={t("perf.metric.sizeTitle")}
                description={t("perf.metric.sizeDesc")}
                rest={restBytes}
                grpc={grpcBytes}
                format={formatBytes}
              />

              <MetricComparison
                title={t("perf.metric.p50Title")}
                description={t("perf.metric.lowerBetter")}
                rest={rest?.p50Ms ?? null}
                grpc={grpc?.p50Ms ?? null}
                format={(v) => formatMs(v)}
              />

              <MetricComparison
                title={t("perf.metric.p95Title")}
                description={t("perf.metric.lowerBetter")}
                rest={rest?.p95Ms ?? null}
                grpc={grpc?.p95Ms ?? null}
                format={(v) => formatMs(v)}
              />

              <MetricComparison
                title={t("perf.metric.rateTitle")}
                description={t("perf.metric.rateDesc")}
                rest={rest?.effectiveRequestsPerSecond ?? null}
                grpc={grpc?.effectiveRequestsPerSecond ?? null}
                format={formatRate}
              />
            </div>

            {sizeDifference !== null && (
              <div className="mt-4 rounded-lg border border-line bg-lavender p-4 text-sm text-on-lavender">
                <p className="font-mono text-xs font-bold">
                  {t("perf.sizeDiffTitle")}
                </p>

                <p className="mt-2 leading-6">
                  {t(
                    sizeDifference >= 0
                      ? "perf.sizeDiffSmaller"
                      : "perf.sizeDiffLarger",
                    {
                      percent: formatDecimal(Math.abs(sizeDifference), 2),
                    },
                  )}
                </p>

                <p className="mt-2 text-xs opacity-80">
                  {t("perf.sizeDiffNote")}
                </p>
              </div>
            )}
          </Panel>
        )}

        {/* Latency distribution */}
        {report?.valid && <LatencyExplorer report={report} />}

        {/* Failed samples */}
        {errors.length > 0 && (
          <Panel>
            <h3 className="font-bold">
              {t("perf.failedSamplesTitle", {
                count: formatNumber(errors.length),
              })}
            </h3>

            <div className="mt-4 space-y-2">
              {errors.slice(0, 5).map((sample) => (
                <div
                  key={`${sample.protocol}-${sample.round}-${sample.iteration}`}
                  className="wrap-break-words rounded-lg border border-danger-border bg-rose p-3 font-mono text-xs text-on-rose"
                >
                  {t("perf.failedSampleRow", {
                    protocol: sample.protocol,
                    round: formatNumber(sample.round),
                    iteration: formatNumber(sample.iteration),
                    error: sample.error ?? "—",
                  })}
                </div>
              ))}
            </div>

            <p className="mt-3 text-xs text-muted">
              {t("perf.exportInspectHint")}
            </p>
          </Panel>
        )}

        {/* Reproducibility information */}
        {report && (
          <Panel>
            <h3 className="font-bold">{t("perf.runInfoTitle")}</h3>

            <dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              {[
                {
                  id: "run-id",
                  label: t("perf.info.runId"),
                  value: report.runId,
                },
                {
                  id: "runtime",
                  label: t("perf.info.runtime"),
                  value: report.runtime,
                },
                {
                  id: "os",
                  label: t("perf.info.os"),
                  value: report.operatingSystem,
                },
                {
                  id: "cpu",
                  label: t("perf.info.cpu"),
                  value: formatNumber(report.processorCount),
                },
                {
                  id: "build",
                  label: t("perf.info.build"),
                  value: report.buildConfiguration,
                },
                {
                  id: "endpoint",
                  label: t("perf.info.endpoint"),
                  value: report.endpoint,
                },
                {
                  id: "started",
                  label: t("perf.info.startedAt"),
                  value: formatDateTime(report.startedAtUtc, "utc"),
                },
                {
                  id: "version",
                  label: t("perf.info.datasetVersion"),
                  value: report.datasetVersion,
                },
                {
                  id: "transport",
                  label: t("perf.info.transport"),
                  value: report.transport,
                },
                {
                  id: "compression",
                  label: t("perf.info.compression"),
                  value: report.compression,
                },
                {
                  id: "warmups",
                  label: t("perf.info.warmups"),
                  value: formatNumber(report.warmupsPerBlock),
                },
                {
                  id: "timeout",
                  label: t("perf.info.timeout"),
                  value: `${formatNumber(report.callTimeoutSeconds)}s`,
                },
              ].map((item) => (
                <div key={item.id}>
                  <dt className="text-muted">{item.label}</dt>
                  <dd className="mt-1 break-all font-mono font-medium">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="mt-5 text-xs text-muted">{t("perf.info.sha256")}</p>

            <p className="mt-2 break-all rounded-lg border border-line bg-paper p-3 font-mono text-xs text-ink">
              {report.datasetSha256}
            </p>
          </Panel>
        )}
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("perf.sidebar.sameDataset")}
          </h3>

          <div className="mt-4 rounded-lg border border-ink bg-paper p-3 text-center font-mono text-sm font-bold">
            {t("perf.sidebar.recordsCount", {
              count: formatNumber(activeCount),
            })}
          </div>

          <p className="my-2 text-center text-muted" aria-hidden="true">
            ↓
          </p>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-line bg-apricot p-3 text-center text-xs text-on-apricot">
              <p className="font-bold">REST</p>
              <p className="mt-1.5 font-mono">JSON</p>
            </div>

            <div className="rounded-lg border border-line bg-sage p-3 text-center text-xs text-on-sage">
              <p className="font-bold">gRPC</p>
              <p className="mt-1.5 font-mono">Protobuf</p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-5 text-muted">
            {t("perf.sidebar.sameDatasetNote")}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("perf.sidebar.execOrder")}
          </h3>

          <div className="mt-4 space-y-2">
            {[1, 2, 3, 4].map((round) => (
              <div
                key={round}
                className="flex items-center gap-2 font-mono text-xs"
              >
                <span className="w-6 text-muted">R{round}</span>

                {(round % 2 === 1 ? ["REST", "gRPC"] : ["gRPC", "REST"]).map(
                  (protocol) => (
                    <div
                      key={protocol}
                      className={`flex-1 rounded-md border border-line p-2 text-center font-semibold ${
                        protocol === "REST"
                          ? "bg-apricot text-on-apricot"
                          : "bg-sage text-on-sage"
                      }`}
                    >
                      {protocol}
                    </div>
                  ),
                )}
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("perf.sidebar.execOrderNote")}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("perf.sidebar.whatWeMeasure")}
          </h3>

          <p className="mt-3 text-sm leading-6 text-muted">
            {t("perf.sidebar.measureBody1")}
          </p>

          <p className="mt-3 text-sm leading-6 text-muted">
            {t("perf.sidebar.measureBody2")}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.protobufContract")}
          </h3>

          <pre className="mt-3 overflow-x-auto rounded-lg border border-line bg-paper p-3 font-mono text-xs leading-6 text-ink">
            <code>
              {`rpc GetRobotBatch (
  BenchmarkRequest
) returns (
  BenchmarkReply
);`}
            </code>
          </pre>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("perf.sidebar.remember")}
          </h3>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("perf.sidebar.rememberBody")}
          </p>
        </Panel>
      </aside>
    </div>
  );
}
