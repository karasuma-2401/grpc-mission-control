import type { BenchmarkReport } from "../../api/benchmark";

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

function format(value: number | null) {
  return value === null ? "—" : `${value.toFixed(2)} ms`;
}

export default function LatencyExplorer({
  report,
}: {
  report: BenchmarkReport;
}) {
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
      path += ` H${px(value)}` + ` V${py((i + 1) / values.length)}`;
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

  return (
    <Panel>
      <h3 className="font-display text-3xl">Latency distribution</h3>

      <p
        className="mt-2 text-sm
                    leading-6 text-muted"
      >
        Tỷ lệ request thành công hoàn tất trong mỗi ngưỡng latency.
      </p>

      <div
        className="mt-5 overflow-hidden
                      rounded-panel border
                      border-line bg-paper"
      >
        <svg
          viewBox="0 0 650 290"
          className="block w-full font-mono"
          role="img"
          aria-label="Empirical latency distribution for REST and gRPC"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1={left}
                x2={left + width}
                y1={py(fraction)}
                y2={py(fraction)}
                stroke="var(--color-line)"
                strokeDasharray="4 4"
              />

              <text
                x={left - 10}
                y={py(fraction) + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--color-muted)"
              >
                {fraction * 100}%
              </text>
            </g>
          ))}

          <path
            d={`M${left} ${top}
                V${bottom}
                H${left + width}`}
            fill="none"
            stroke="var(--color-ink)"
          />

          <path
            d={buildCdf(rest)}
            fill="none"
            stroke="var(--color-request)"
            strokeWidth="2.5"
          />

          <path
            d={buildCdf(grpc)}
            fill="none"
            stroke="var(--color-response)"
            strokeWidth="2.5"
          />

          <line
            x1={left}
            x2={left + width}
            y1={py(0.95)}
            y2={py(0.95)}
            stroke="var(--color-muted)"
            strokeDasharray="3 4"
          />

          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <text
              key={fraction}
              x={left + fraction * width}
              y={bottom + 20}
              fontSize="11"
              textAnchor="middle"
              fill="var(--color-muted)"
            >
              {(max * fraction).toFixed(1)}
            </text>
          ))}

          <text
            x={left + width / 2}
            y="282"
            textAnchor="middle"
            fontSize="12"
            fill="var(--color-muted)"
          >
            Latency (ms)
          </text>
        </svg>

        <div
          className="flex flex-wrap
                        gap-5 border-t
                        border-line p-3
                        text-xs"
        >
          <span className="text-request">REST · {rest.length} samples</span>

          <span className="text-sage-dark">gRPC · {grpc.length} samples</span>
        </div>
      </div>

      <h4 className="mt-7 font-bold">Round-by-round comparison</h4>

      <div className="mt-4 overflow-x-auto">
        <table
          className="w-full text-left
                          font-mono text-xs"
        >
          <thead
            className="border-b
                            border-line text-muted"
          >
            <tr>
              <th className="p-3">Round</th>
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
                  <td className="p-3">{round}</td>
                  <td className="p-3">{format(median(r))}</td>
                  <td className="p-3">{format(median(g))}</td>
                  <td className="p-3">{format(percentile95(r))}</td>
                  <td className="p-3">{format(percentile95(g))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p
        className="mt-4 text-xs
                    leading-5 text-muted"
      >
        Calculated from recorded successful samples. The horizontal axis
        includes the largest observed latency.
      </p>
    </Panel>
  );
}
