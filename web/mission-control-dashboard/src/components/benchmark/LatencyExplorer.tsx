import type { BenchmarkReport } from "../../api/benchmark";
import { useI18n } from "../../i18n/useI18n";

import Panel from "../ui/Panel";

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function percentile95(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1];
}

export default function LatencyExplorer({
  report,
}: {
  report: BenchmarkReport;
}) {
  const { t, formatMs, formatDecimal, formatNumber } = useI18n();

  const successful = report.samples.filter((sample) => sample.success);

  const rest = successful
    .filter((sample) => sample.protocol === "REST")
    .map((sample) => sample.latencyMs)
    .sort((a, b) => a - b);

  const grpc = successful
    .filter((sample) => sample.protocol === "gRPC")
    .map((sample) => sample.latencyMs)
    .sort((a, b) => a - b);

  const max = Math.max(1, ...rest, ...grpc);

  const left = 60;
  const top = 20;
  const width = 560;
  const height = 220;
  const bottom = top + height;

  const px = (value: number) => left + (value / max) * width;
  const py = (fraction: number) => bottom - fraction * height;

  function buildCdf(values: number[]) {
    if (values.length === 0) return "";
    let path = `M${left} ${bottom}`;
    values.forEach((value, i) => {
      path += ` H${px(value)} V${py((i + 1) / values.length)}`;
    });
    path += ` H${left + width}`;
    return path;
  }

  const rounds = Array.from({ length: report.rounds }, (_, i) => i + 1);

  function getValues(protocol: "REST" | "gRPC", round: number) {
    return successful
      .filter(
        (sample) => sample.protocol === protocol && sample.round === round,
      )
      .map((sample) => sample.latencyMs);
  }

  function formatCell(value: number | null) {
    return value === null ? "—" : formatMs(value, 2);
  }

  return (
    <Panel>
      <h3 className="font-display text-3xl">{t("ecdf.title")}</h3>

      <p className="mt-2 text-sm leading-6 text-muted">{t("ecdf.subtitle")}</p>

      <div className="mt-5 overflow-hidden rounded-panel border border-line bg-paper">
        <svg
          key={report.runId}
          viewBox="0 0 650 292"
          className="block w-full font-mono"
          role="img"
          aria-label={t("ecdf.aria")}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1={left}
                x2={left + width}
                y1={py(fraction)}
                y2={py(fraction)}
                stroke="var(--mc-line)"
                strokeDasharray="4 4"
              />

              <text
                x={left - 10}
                y={py(fraction) + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--mc-muted)"
              >
                {fraction * 100}%
              </text>
            </g>
          ))}

          <path
            d={`M${left} ${top} V${bottom} H${left + width}`}
            fill="none"
            stroke="var(--mc-ink)"
          />

          <path
            d={buildCdf(rest)}
            fill="none"
            stroke="var(--mc-request)"
            strokeWidth="2.5"
            className="ecdf-curve-reveal"
          />

          <path
            d={buildCdf(grpc)}
            fill="none"
            stroke="var(--mc-response)"
            strokeWidth="2.5"
            className="ecdf-curve-reveal"
          />

          <line
            x1={left}
            x2={left + width}
            y1={py(0.95)}
            y2={py(0.95)}
            stroke="var(--mc-muted)"
            strokeDasharray="3 4"
          />
          <text
            x={left + width - 4}
            y={py(0.95) - 5}
            textAnchor="end"
            fontSize="10"
            fill="var(--mc-muted)"
          >
            p95
          </text>

          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <text
              key={fraction}
              x={left + fraction * width}
              y={bottom + 20}
              fontSize="11"
              textAnchor="middle"
              fill="var(--mc-muted)"
            >
              {formatDecimal(max * fraction, 1)}
            </text>
          ))}

          <text
            x={left + width / 2}
            y="283"
            textAnchor="middle"
            fontSize="12"
            fill="var(--mc-muted)"
          >
            {t("ecdf.xAxis")}
          </text>
        </svg>

        <div className="flex flex-wrap gap-5 border-t border-line bg-surface p-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-2 text-request-text">
            <span
              className="h-0.5 w-4 bg-request"
              aria-hidden="true"
            />
            {t("ecdf.legendRest", { count: formatNumber(rest.length) })}
          </span>

          <span className="inline-flex items-center gap-2 text-response-text">
            <span
              className="h-0.5 w-4 bg-response"
              aria-hidden="true"
            />
            {t("ecdf.legendGrpc", { count: formatNumber(grpc.length) })}
          </span>
        </div>
      </div>

      <h4 className="mt-7 font-bold">{t("ecdf.roundTableTitle")}</h4>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="p-3">{t("ecdf.col.round")}</th>
              <th className="p-3">REST p50</th>
              <th className="p-3">gRPC p50</th>
              <th className="p-3">REST p95</th>
              <th className="p-3">gRPC p95</th>
            </tr>
          </thead>

          <tbody>
            {rounds.map((round) => {
              const r = getValues("REST", round);
              const g = getValues("gRPC", round);

              return (
                <tr key={round} className="border-b border-line/60">
                  <td className="p-3">{formatNumber(round)}</td>
                  <td className="p-3 tabular-nums">{formatCell(median(r))}</td>
                  <td className="p-3 tabular-nums">{formatCell(median(g))}</td>
                  <td className="p-3 tabular-nums">
                    {formatCell(percentile95(r))}
                  </td>
                  <td className="p-3 tabular-nums">
                    {formatCell(percentile95(g))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs leading-5 text-muted">{t("ecdf.footnote")}</p>
    </Panel>
  );
}
