import type { RobotSnapshot } from "../../api/robots";

type RobotSnapshotPanelProps = {
  robot: RobotSnapshot | null;
};

export default function RobotSnapshotPanel({ robot }: RobotSnapshotPanelProps) {
  const stats = [
    {
      label: "Robot ID",
      value: robot?.robotId ?? "—",
    },
    {
      label: "Status",
      value: robot?.status ?? "—",
    },
    {
      label: "Position",
      value: robot ? `(${robot.x}, ${robot.y})` : "—",
    },
    {
      label: "Battery",
      value: robot ? `${robot.batteryPercent}%` : "—",
    },
    {
      label: "Speed",
      value: robot?.speed ?? "—",
    },
    {
      label: "Sequence",
      value: robot?.sequence ?? "—",
    },
  ];

  return (
    <section
      className="rounded-panel border border-line
                        bg-surface p-5 shadow-paper"
    >
      <div
        className="mb-4 flex flex-wrap
                      items-center justify-between gap-2"
      >
        <h2 className="font-bold">Robot Snapshot</h2>

        <span
          className="rounded-md border border-line
                         bg-paper px-2 py-1 text-xs
                         text-muted"
        >
          Server data
        </span>
      </div>

      <div
        className="grid gap-5
                      md:grid-cols-[1fr_1fr]"
      >
        {/* Robot map */}
        <div
          className="relative overflow-hidden
                        rounded-lg border border-line
                        bg-paper p-2"
        >
          <svg
            viewBox="0 0 100 60"
            className="w-full"
            role="img"
            aria-label={
              robot
                ? `Robot ${robot.robotId} tại ${robot.x}, ${robot.y}`
                : "Bản đồ chưa có dữ liệu robot"
            }
          >
            <defs>
              <pattern
                id="robot-grid"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M10 0 H0 V10"
                  fill="none"
                  stroke="var(--color-line)"
                  strokeWidth="0.25"
                />
              </pattern>
            </defs>

            <rect width="100" height="60" fill="url(#robot-grid)" />

            {robot && (
              <g transform={`translate(${robot.x} ${robot.y})`}>
                <circle r="6" fill="var(--color-sage)" opacity="0.5" />

                <rect
                  x="-3"
                  y="-3"
                  width="6"
                  height="6"
                  rx="1.2"
                  fill="var(--color-sage)"
                  stroke="var(--color-ink)"
                  strokeWidth="0.5"
                />

                <rect
                  x="-1.4"
                  y="-1.4"
                  width="2.8"
                  height="2.8"
                  rx="0.4"
                  fill="var(--color-ink)"
                />

                <text
                  y="-5"
                  textAnchor="middle"
                  fontSize="4"
                  fontWeight="bold"
                  fill="var(--color-ink)"
                >
                  {robot.robotId}
                </text>
              </g>
            )}
          </svg>

          {!robot && (
            <div
              className="absolute inset-0 flex
                            items-center justify-center"
            >
              <p
                className="rounded-md border border-line
                            bg-surface px-3 py-2
                            text-xs text-muted"
              >
                No snapshot received
              </p>
            </div>
          )}
        </div>

        {/* Robot statistics */}
        <dl
          className="grid grid-cols-2 gap-2
                       sm:grid-cols-3
                       md:grid-cols-2"
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border
                         border-line bg-paper p-3"
            >
              <dt className="text-xs text-muted">{stat.label}</dt>

              <dd className="mt-2 text-lg font-bold">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="mt-4 warp-break-words text-xs text-muted">
        Observed at:{" "}
        {robot ? new Date(robot.observedAtUtc).toLocaleString("vi-VN") : "—"}
      </p>
    </section>
  );
}
