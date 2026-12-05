import type { RobotSnapshot } from "../../api/robots";
import { useI18n } from "../../i18n/useI18n";

import WarehouseMap from "./WarehouseMap";
import Panel from "../ui/Panel";

type RobotSnapshotPanelProps = {
  robot: RobotSnapshot | null;
};

export default function RobotSnapshotPanel({ robot }: RobotSnapshotPanelProps) {
  const {
    t,
    formatCoordinates,
    formatDecimal,
    formatNumber,
    formatDateTime,
    formatRobotStatus,
  } = useI18n();

  const stats = [
    {
      id: "robot-id",
      label: t("robot.id"),
      value: robot?.robotId ?? "—",
    },
    {
      id: "status",
      label: t("robot.status"),
      value: robot ? formatRobotStatus(robot.status) : "—",
    },
    {
      id: "position",
      label: t("robot.position"),
      value: robot ? `(${formatCoordinates(robot.x, robot.y)})` : "—",
    },
    {
      id: "battery",
      label: t("robot.battery"),
      value: robot ? `${formatNumber(robot.batteryPercent)}%` : "—",
    },
    {
      id: "speed",
      label: t("robot.speed"),
      value: robot ? formatDecimal(robot.speed, 1) : "—",
    },
    {
      id: "sequence",
      label: t("robot.sequenceShort"),
      value: robot ? formatNumber(robot.sequence) : "—",
    },
  ];

  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{t("robot.snapshotTitle")}</h2>

        <span className="rounded-md border border-line bg-paper px-2.5 py-1 text-xs text-muted">
          {t("robot.serverData")}
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_1fr]">
        <div className="relative overflow-hidden rounded-lg border border-line bg-paper p-2">
          <WarehouseMap robot={robot} />

          {!robot && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="rounded-md border border-line bg-surface px-3 py-2 text-xs text-muted shadow-paper">
                {t("robot.noSnapshot")}
              </p>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="rounded-lg border border-line bg-paper p-3"
            >
              <dt className="text-xs text-muted">{stat.label}</dt>
              <dd className="mt-2 text-lg font-bold tabular-nums">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="mt-4 wrap-break-words text-xs text-muted">
        {t("common.observedAt")}:{" "}
        {robot ? formatDateTime(robot.observedAtUtc, "datetime") : "—"}
      </p>
    </Panel>
  );
}
