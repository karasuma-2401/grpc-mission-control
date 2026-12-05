import { useState } from "react";

import { Activity, Download, LoaderCircle, Play } from "lucide-react";

import {
  exportBenchmarkJson,
  exportBenchmarkCsv,
  type DatasetSize,
} from "./api/benchmark";

import { formatBytes } from "./api/transfer";

import { useBenchmark } from "./hooks/useBenchmark";

import MetricComparison from "./components/benchmark/MetricComparison";

const datasetSizes: DatasetSize[] = [100, 1000, 10000];

const panelClass =
  "rounded-panel border border-line " + "bg-surface p-5 shadow-paper";

const primaryButton =
  "inline-flex items-center gap-2 " +
  "rounded-lg border border-ink bg-sage " +
  "px-4 py-3 text-sm font-bold shadow-hard " +
  "transition-all hover:-translate-y-0.5 " +
  "active:translate-y-[3px] active:shadow-none " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center gap-2 " +
  "rounded-lg border border-ink bg-paper " +
  "px-4 py-2 text-sm hover:bg-lavender " +
  "disabled:opacity-50";

const formatMs = (value: number) => `${value.toFixed(3)} ms`;

const formatRate = (value: number) => `${value.toFixed(2)} req/s`;

export default function PerformanceLab() {
  const [count, setCount] = useState<DatasetSize>(1000);

  const benchmark = useBenchmark();

  const report = benchmark.report;

  const rest = report?.rest;
  const grpc = report?.grpc;

  const restBytes = rest?.responseBytes ?? null;
  const grpcBytes = grpc?.responseBytes ?? null;

  const sizeDifference =
    restBytes !== null && grpcBytes !== null && restBytes > 0
      ? ((restBytes - grpcBytes) / restBytes) * 100
      : null;

  const errors = report?.samples.filter((sample) => !sample.success) ?? [];

  return (
    <div
      className="grid gap-5
                    xl:grid-cols-[minmax(0,1fr)_300px]"
    >
      {/* Main workspace */}
      <div className="min-w-0 space-y-5">
        {/* Benchmark controls */}
        <section className={panelClass}>
          <p className="text-xs font-bold text-muted">
            05. Experiments / Performance
          </p>

          <div className="mt-3 flex items-center gap-3">
            <Activity size={30} className="shrink-0 text-sage-dark" />

            <h2 className="text-3xl font-bold">Performance Lab</h2>
          </div>

          <p className="mt-3 text-sm leading-6 text-muted">
            So sánh REST / JSON và gRPC / Protobuf bằng cùng một dataset, server
            và điều kiện truyền tải.
          </p>

          <p className="mt-6 text-xs font-bold">DATASET SIZE</p>

          <div className="mt-3 grid grid-cols-3 gap-3">
            {datasetSizes.map((size) => (
              <button
                key={size}
                type="button"
                disabled={benchmark.active}
                aria-pressed={count === size}
                onClick={() => {
                  setCount(size);
                  benchmark.clear();
                }}
                className={`rounded-lg border
                            px-3 py-4 text-center
                            text-sm font-bold
                            disabled:opacity-60 ${
                              count === size
                                ? "border-ink bg-sage shadow-hard"
                                : "border-line bg-paper hover:bg-lavender"
                            }`}
              >
                {size.toLocaleString("en-US")}

                <span
                  className="mt-1 block
                                 text-xs font-normal"
                >
                  records
                </span>
              </button>
            ))}
          </div>

          {/* Benchmark configuration */}
          <div
            className="mt-5 grid grid-cols-2
                          gap-2 sm:grid-cols-3"
          >
            {[
              ["Transport", "HTTP/2"],
              ["Security", "TLS"],
              ["Concurrency", "1"],
              ["Rounds", "4"],
              ["Samples / protocol", "100"],
              ["Payload compression", "Off"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg border
                           border-line bg-paper p-3"
              >
                <p className="text-xs text-muted">{label}</p>

                <p className="mt-2 font-bold">{value}</p>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div
            className="mt-6 flex flex-wrap
                          items-center gap-3"
          >
            <button
              type="button"
              className={primaryButton}
              disabled={benchmark.active}
              onClick={() => {
                void benchmark.start(count);
              }}
            >
              {benchmark.active ? (
                <LoaderCircle size={18} className="motion-safe:animate-spin" />
              ) : (
                <Play size={18} />
              )}

              {benchmark.active ? "Running..." : "Run Benchmark"}
            </button>

            <button
              type="button"
              disabled={!benchmark.active}
              onClick={benchmark.cancel}
              className="rounded-lg border
                         border-red-700 bg-rose
                         px-4 py-3 text-sm
                         disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              className={secondaryButton}
              disabled={benchmark.active}
              onClick={benchmark.clear}
            >
              Clear
            </button>
          </div>

          <div role="status" className="mt-4 text-xs text-muted">
            {benchmark.active
              ? "Executing warm-up and measured rounds in .NET."
              : benchmark.phase === "cancelled"
                ? "Benchmark cancelled."
                : benchmark.phase === "completed"
                  ? "Benchmark finished."
                  : "Ready."}
          </div>

          {benchmark.error && (
            <div
              role="alert"
              className="mt-4 wrap-break-words
                         rounded-lg border
                         border-red-700 bg-rose
                         p-4 text-sm"
            >
              {benchmark.error}
            </div>
          )}
        </section>

        {/* Summary results */}
        <section className={panelClass}>
          <h3 className="font-bold">Benchmark Results</h3>

          {!report ? (
            <div
              className="mt-4 rounded-lg
                            border border-dashed
                            border-line bg-paper
                            py-12 text-center
                            text-sm text-muted"
            >
              Awaiting actual benchmark measurements.
            </div>
          ) : (
            <>
              <p className="mt-2 text-xs text-muted">
                Dataset: {report.recordCount.toLocaleString()}
                {" records"}
              </p>

              <div
                className="mt-4 grid gap-3
                              sm:grid-cols-2"
              >
                {[
                  {
                    name: "REST / JSON",
                    metrics: report.rest,
                    color: "bg-apricot",
                  },
                  {
                    name: "gRPC / Protobuf",
                    metrics: report.grpc,
                    color: "bg-sage",
                  },
                ].map((item) => (
                  <div
                    key={item.name}
                    className={`rounded-lg border
                                border-line p-4
                                ${item.color}`}
                  >
                    <p className="font-bold">{item.name}</p>

                    <p
                      className="mt-3 text-3xl
                                  font-bold tabular-nums"
                    >
                      {item.metrics.successful}/{item.metrics.attempts}
                    </p>

                    <p className="mt-1 text-xs">Successful requests</p>

                    <p className="mt-3 text-xs">
                      Errors: {item.metrics.errors}
                    </p>

                    <p className="mt-2 text-xs">
                      Mean:{" "}
                      {item.metrics.meanMs !== null
                        ? formatMs(item.metrics.meanMs)
                        : "—"}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className={`mt-4 rounded-lg
                            border p-3 text-sm ${
                              report.valid
                                ? "border-sage-dark bg-sage/40"
                                : "border-red-700 bg-rose"
                            }`}
              >
                {report.valid
                  ? "VALID — All measured responses passed dataset validation."
                  : "INVALID — Do not use this run to draw performance conclusions."}
              </div>

              {report.buildConfiguration === "Debug" && (
                <p
                  className="mt-3 rounded-lg
                              border border-line
                              bg-apricot p-3 text-xs"
                >
                  Runner was built in Debug mode. Use Release mode for final
                  measurements.
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => exportBenchmarkJson(report)}
                >
                  <Download size={16} />
                  JSON
                </button>

                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => exportBenchmarkCsv(report)}
                >
                  <Download size={16} />
                  CSV
                </button>
              </div>
            </>
          )}
        </section>

        {/* Comparative charts */}
        {report?.valid && (
          <section className={panelClass}>
            <h3 className="font-bold">Measured Comparison</h3>

            <div
              className="mt-4 grid gap-4
                            md:grid-cols-2"
            >
              <MetricComparison
                title="Serialized response size"
                description="Lower is smaller."
                rest={restBytes}
                grpc={grpcBytes}
                format={formatBytes}
              />

              <MetricComparison
                title="Median latency (p50)"
                description="Lower is better."
                rest={rest?.p50Ms ?? null}
                grpc={grpc?.p50Ms ?? null}
                format={formatMs}
              />

              <MetricComparison
                title="Tail latency (p95)"
                description="Lower is better."
                rest={rest?.p95Ms ?? null}
                grpc={grpc?.p95Ms ?? null}
                format={formatMs}
              />

              <MetricComparison
                title="Effective request rate"
                description="Higher is better; concurrency = 1."
                rest={rest?.effectiveRequestsPerSecond ?? null}
                grpc={grpc?.effectiveRequestsPerSecond ?? null}
                format={formatRate}
              />
            </div>

            {sizeDifference !== null && (
              <div
                className="mt-4 rounded-lg
                              border border-line
                              bg-lavender p-4 text-sm"
              >
                <p className="font-bold">RESPONSE SIZE DIFFERENCE</p>

                <p className="mt-2 leading-6">
                  Protobuf response is {Math.abs(sizeDifference).toFixed(2)}%{" "}
                  {sizeDifference >= 0 ? "smaller" : "larger"} than JSON in this
                  run.
                </p>

                <p className="mt-2 text-xs text-muted">
                  Serialized payload only. Not total network traffic.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Failed samples */}
        {errors.length > 0 && (
          <section className={panelClass}>
            <h3 className="font-bold">Failed Samples ({errors.length})</h3>

            <div className="mt-4 space-y-2">
              {errors.slice(0, 5).map((sample) => (
                <div
                  key={`${sample.protocol}-${sample.round}-${sample.iteration}`}
                  className="wrap-break-words rounded-lg
                             border border-line
                             bg-rose p-3 text-xs"
                >
                  {sample.protocol} · Round {sample.round}
                  {" · Request "}
                  {sample.iteration}
                  {": "}
                  {sample.error}
                </div>
              ))}
            </div>

            <p className="mt-3 text-xs text-muted">
              Export the full report to inspect every sample.
            </p>
          </section>
        )}

        {/* Reproducibility information */}
        {report && (
          <section className={panelClass}>
            <h3 className="font-bold">Run Information</h3>

            <dl
              className="mt-4 grid gap-4
                           text-xs sm:grid-cols-2"
            >
              {[
                ["Run ID", report.runId],
                ["Runtime", report.runtime],
                ["Operating system", report.operatingSystem],
                ["Logical processors", report.processorCount],
                ["Build", report.buildConfiguration],
                ["Endpoint", report.endpoint],
                ["Started at (UTC)", report.startedAtUtc],
                ["Dataset version", report.datasetVersion],
                ["Transport", report.transport],
                ["Compression", report.compression],
                ["Warm-ups / block", report.warmupsPerBlock],
                ["Timeout / call", `${report.callTimeoutSeconds}s`],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted">{label}</dt>

                  <dd
                    className="mt-1 break-all
                                 font-medium"
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="mt-5 text-xs text-muted">Dataset SHA-256</p>

            <p
              className="mt-2 break-all rounded-lg
                          border border-line
                          bg-paper p-3 text-xs"
            >
              {report.datasetSha256}
            </p>
          </section>
        )}
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <section className={panelClass}>
          <h3 className="text-xs font-bold">SAME DATASET</h3>

          <div
            className="mt-4 rounded-lg border
                          border-ink bg-paper
                          p-3 text-center"
          >
            {count.toLocaleString()} robot records
          </div>

          <p className="my-2 text-center text-muted">↓</p>

          <div className="grid grid-cols-2 gap-2">
            <div
              className="rounded-lg border
                            border-line bg-apricot
                            p-3 text-center text-xs"
            >
              <p className="font-bold">REST</p>

              <p className="mt-2">JSON</p>
            </div>

            <div
              className="rounded-lg border
                            border-line bg-sage
                            p-3 text-center text-xs"
            >
              <p className="font-bold">gRPC</p>

              <p className="mt-2">Protobuf</p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-5 text-muted">
            Hai endpoint sử dụng cùng dữ liệu logic trên cùng một ASP.NET Core
            server.
          </p>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">EXECUTION ORDER</h3>

          <div className="mt-4 space-y-2">
            {[1, 2, 3, 4].map((round) => (
              <div
                key={round}
                className="flex items-center gap-2
                           text-xs"
              >
                <span>R{round}</span>

                {(round % 2 === 1 ? ["REST", "gRPC"] : ["gRPC", "REST"]).map(
                  (protocol) => (
                    <div
                      key={protocol}
                      className={`flex-1 rounded-md
                                border border-line
                                p-2 text-center ${
                                  protocol === "REST" ? "bg-apricot" : "bg-sage"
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
            5 warm-up requests trước mỗi block. Không chạy hai protocol đồng
            thời.
          </p>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">WHAT WE MEASURE</h3>

          <p className="mt-3 text-sm leading-6 text-muted">
            Latency được đo từ trước khi gọi API đến sau khi nhận và deserialize
            response.
          </p>

          <p className="mt-3 text-sm leading-6 text-muted">
            Không tính thời gian xử lý biểu đồ, giao diện hay xuất báo cáo.
          </p>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">PROTOBUF CONTRACT</h3>

          <pre
            className="mt-3 overflow-x-auto
                          rounded-lg border
                          border-line bg-paper
                          p-3 text-xs leading-6"
          >
            <code>
              {`rpc GetRobotBatch (
  BenchmarkRequest
) returns (
  BenchmarkReply
);`}
            </code>
          </pre>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">REMEMBER</h3>

          <p className="mt-3 text-xs leading-5 text-muted">
            Kết quả phụ thuộc dataset, phần cứng, runtime, workload và cách
            triển khai. Không có giao thức nào luôn nhanh hơn trong mọi trường
            hợp.
          </p>
        </section>
      </aside>
    </div>
  );
}
