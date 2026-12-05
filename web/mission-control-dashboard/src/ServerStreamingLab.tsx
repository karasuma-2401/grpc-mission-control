import { useState } from "react";

import { startMission, resetMission } from "./api/robots";
import { useTelemetry, type TelemetryPhase } from "./hooks/useTelemetry";
import { useI18n } from "./i18n/useI18n";
import type { TranslationKey } from "./i18n/messages";

import WarehouseMap from "./components/robot/WarehouseMap";
import StreamingDiagram from "./components/rpc/StreamingDiagram";
import Button from "./components/ui/Button";
import LabIntro from "./components/ui/LabIntro";
import Panel from "./components/ui/Panel";
import TechnicalDetails from "./components/ui/TechnicalDetails";
import LessonSteps from "./components/learning/LessonSteps";

type MissionOutcome = {
  action: "start" | "reset";
  status: string;
};

const phaseLabelKeys: Record<TelemetryPhase, TranslationKey> = {
  idle: "server.phase.idle",
  connecting: "server.phase.connecting",
  waiting: "server.phase.waiting",
  watching: "server.phase.watching",
  stopped: "server.phase.stopped",
  completed: "server.phase.completed",
  error: "server.phase.error",
};

export default function ServerStreamingLab() {
  const {
    t,
    formatCoordinates,
    formatDecimal,
    formatNumber,
    formatDateTime,
    formatRobotStatus,
  } = useI18n();
  const telemetry = useTelemetry();

  const [missionBusy, setMissionBusy] = useState(false);
  // Store structured outcome so switching VI <-> EN re-translates immediately without re-sending any RPC.
  const [missionResult, setMissionResult] = useState<MissionOutcome | null>(
    null,
  );
  const [missionError, setMissionError] = useState<string | null>(null);

  const robot = telemetry.frame?.robot ?? null;
  const messagesReceived = telemetry.frame?.grpcMessagesReceived ?? 0;

  async function handleMission(action: "start" | "reset") {
    if (missionBusy) return;

    setMissionBusy(true);
    setMissionResult(null);
    setMissionError(null);

    try {
      const result =
        action === "start"
          ? await startMission("R1")
          : await resetMission("R1");

      setMissionResult({
        action,
        status: result.robot.status,
      });

      // Do not update the telemetry map using the response of this Unary RPC.
    } catch (error) {
      setMissionError(
        error instanceof Error ? error.message : t("common.unknownError"),
      );
    } finally {
      setMissionBusy(false);
    }
  }

  const stats = [
    { id: "robot", label: t("robot.robot"), value: robot?.robotId ?? "—" },
    {
      id: "status",
      label: t("robot.status"),
      value: robot ? formatRobotStatus(robot.status) : "—",
    },
    {
      id: "position",
      label: t("robot.position"),
      value: robot ? formatCoordinates(robot.x, robot.y) : "—",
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
      label: t("robot.sequence"),
      value: robot ? formatNumber(robot.sequence) : "—",
    },
  ];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* Main workspace */}
      <div className="min-w-0 space-y-5">
        <Panel>
          <LabIntro
            chapter={t("nav.group.comm")}
            title="Server Streaming"
            description={t("server.description")}
          />

          <div className="my-5">
            <StreamingDiagram
              phase={telemetry.phase}
              runSeq={telemetry.runSeq}
              streamId={telemetry.frame?.streamId ?? null}
              messagesReceived={messagesReceived}
            />

            <p className="mt-2 text-xs text-muted">
              {t("server.diagramCaption")}
            </p>
          </div>

          {/* Streaming controls */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={telemetry.active}
              onClick={() => {
                void telemetry.startWatching("R1");
              }}
            >
              {t("server.watch")}
            </Button>

            <Button
              variant="secondary"
              disabled={!telemetry.active}
              onClick={telemetry.stopWatching}
            >
              {t("server.stop")}
            </Button>

            <span
              role="status"
              className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                telemetry.phase === "watching"
                  ? "border-response bg-sage text-on-sage"
                  : telemetry.phase === "error"
                    ? "border-danger-border bg-rose text-on-rose"
                    : "border-line bg-paper text-muted"
              }`}
            >
              {t(phaseLabelKeys[telemetry.phase])}
            </span>
          </div>

          {telemetry.error && (
            <div
              role="alert"
              className="mt-4 wrap-break-words rounded-lg border border-danger-border bg-rose p-3.5 text-sm text-on-rose"
            >
              <p className="font-bold">{t("server.streamErrorTitle")}</p>
              <TechnicalDetails detail={telemetry.error} />
            </div>
          )}
        </Panel>

        {/* Warehouse simulation */}
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{t("warehouse.title")}</h3>

            <span className="text-xs text-muted">
              {telemetry.phase === "watching"
                ? t("warehouse.liveState")
                : t("warehouse.lastState")}
            </span>
          </div>

          <WarehouseMap robot={robot} live={telemetry.phase === "watching"} />

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              disabled={missionBusy}
              onClick={() => {
                void handleMission("start");
              }}
            >
              {t("server.startMission")}
            </Button>

            <Button
              variant="secondary"
              disabled={missionBusy}
              onClick={() => {
                void handleMission("reset");
              }}
            >
              {t("server.resetMission")}
            </Button>
          </div>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("server.missionNote")}
          </p>

          {missionResult && (
            <p className="mt-3 rounded-md border border-response/40 bg-sage-soft px-3 py-2 text-xs font-medium text-response-text">
              {t("server.missionResult", {
                action: t(
                  missionResult.action === "start"
                    ? "server.missionAction.start"
                    : "server.missionAction.reset",
                ),
                status: formatRobotStatus(missionResult.status),
              })}
            </p>
          )}

          {missionError && (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-danger-border bg-rose p-3 text-xs text-on-rose"
            >
              <p className="font-bold">{t("server.missionErrorTitle")}</p>
              <TechnicalDetails detail={missionError} />
            </div>
          )}

          {/* Robot telemetry stats */}
          <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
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

          <p className="mt-4 text-xs text-muted">
            {t("common.observedAt")}:{" "}
            {robot ? formatDateTime(robot.observedAtUtc, "time") : "—"}
          </p>
        </Panel>

        {/* Message history */}
        <Panel>
          <h3 className="font-bold">{t("server.recentTitle")}</h3>

          <p className="mt-2 text-xs text-muted">
            {t("server.recentSubtitle")}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="p-2">{t("server.col.message")}</th>
                  <th className="p-2">{t("server.col.sequence")}</th>
                  <th className="p-2">{t("server.col.position")}</th>
                  <th className="p-2">{t("server.col.status")}</th>
                </tr>
              </thead>

              <tbody>
                {telemetry.recent.map((frame) => (
                  <tr
                    key={`${frame.streamId}-${frame.grpcMessagesReceived}`}
                    className="border-b border-line/60"
                  >
                    <td className="p-2 font-mono font-bold text-response-text">
                      #{formatNumber(frame.grpcMessagesReceived)}
                    </td>

                    <td className="p-2 font-mono tabular-nums">
                      {formatNumber(frame.robot.sequence)}
                    </td>

                    <td className="p-2 font-mono tabular-nums">
                      {formatCoordinates(frame.robot.x, frame.robot.y)}
                    </td>

                    <td className="p-2">
                      {formatRobotStatus(frame.robot.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {telemetry.recent.length === 0 && (
              <p className="py-6 text-center text-xs text-muted">
                {t("server.emptyRecent")}
              </p>
            )}
          </div>
        </Panel>

        <LessonSteps kind="server" />
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("server.metricsTitle")}
          </h3>

          <div className="mt-4 rounded-lg border border-line bg-sage p-4 text-on-sage">
            <p className="text-xs font-semibold">{t("server.messagesRead")}</p>

            <p className="mt-2 font-mono text-4xl font-bold tabular-nums">
              {formatNumber(messagesReceived)}
            </p>

            <p className="mt-2 text-xs opacity-85">
              {t("server.lastReported")}
            </p>
          </div>

          <p className="mt-4 break-all font-mono text-xs text-muted">
            {t("server.streamId")}: {telemetry.frame?.streamId ?? "—"}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.protobufContract")}
          </h3>

          <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-paper p-3 font-mono text-xs leading-6 text-ink">
            <code>
              {"rpc WatchTelemetry (\n  RobotRequest\n) returns (\n  "}
              <span className="rounded-sm bg-lavender px-1 font-bold text-on-lavender">
                stream
              </span>
              {" RobotState\n);"}
            </code>
          </pre>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.howItWorks")}
          </h3>

          <p className="mt-4 text-sm leading-6 text-muted">
            {t("server.howBody")}
          </p>

          <div className="mt-4 rounded-lg border border-line bg-lavender p-3 text-on-lavender">
            <p className="font-mono text-xs font-bold">{t("common.tryThis")}</p>

            <ol className="mt-2 list-decimal space-y-2 pl-4 text-xs leading-5">
              <li>{t("server.tryStep1")}</li>
              <li>{t("server.tryStep2")}</li>
              <li>{t("server.tryStep3")}</li>
              <li>{t("server.tryStep4")}</li>
            </ol>

            <p className="mt-3 text-xs leading-5 font-medium">
              {t("server.tryNote")}
            </p>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
