import type { RobotSnapshot } from "../../api/robots";

import WarehouseMap from "./WarehouseMap";
import Panel from "../ui/Panel";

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
    <Panel>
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
          <WarehouseMap robot={robot} />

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

      <p className="mt-4 wrap-break-words text-xs text-muted">
        Observed at:{" "}
        {robot ? new Date(robot.observedAtUtc).toLocaleString("vi-VN") : "—"}
      </p>
    </Panel>
  );
}
