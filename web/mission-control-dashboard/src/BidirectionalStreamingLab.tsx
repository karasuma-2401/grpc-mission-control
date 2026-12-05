import type { ControlAction } from "./api/robotControl";
import { useRobotControl } from "./hooks/useRobotControl";
import { useI18n } from "./i18n/useI18n";
import type { TranslationKey } from "./i18n/messages";

import WarehouseMap from "./components/robot/WarehouseMap";
import BidirectionalDiagram from "./components/rpc/BidirectionalDiagram";
import Button from "./components/ui/Button";
import LabIntro from "./components/ui/LabIntro";
import Panel from "./components/ui/Panel";
import TechnicalDetails from "./components/ui/TechnicalDetails";
import LessonSteps from "./components/learning/LessonSteps";

const controlActions: ControlAction[] = ["Start", "Pause", "Resume", "Reset"];

const phaseLabelKeys: Record<string, TranslationKey> = {
  idle: "bidi.phase.idle",
  connecting: "bidi.phase.connecting",
  waiting: "bidi.phase.waiting",
  open: "bidi.phase.open",
  closing: "bidi.phase.closing",
  completed: "bidi.phase.completed",
  cancelled: "bidi.phase.cancelled",
  error: "bidi.phase.error",
};

export default function BidirectionalStreamingLab() {
  const {
    t,
    formatCoordinates,
    formatDecimal,
    formatNumber,
    formatRobotStatus,
    formatControlAction,
  } = useI18n();
  const control = useRobotControl();

  const robot = control.frame?.robot ?? null;
  const commandsWritten = control.frame?.grpcCommandsWritten ?? 0;
  const eventsRead = control.frame?.grpcEventsRead ?? 0;
  const telemetryRead = control.frame?.grpcTelemetryRead ?? 0;
  const acksRead = eventsRead - telemetryRead;

  const stats = [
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
      label: t("robot.sequenceShort"),
      value: robot ? formatNumber(robot.sequence) : "—",
    },
    {
      id: "robot",
      label: t("robot.robot"),
      value: robot?.robotId ?? "—",
    },
  ];

  const metrics = [
    {
      id: "commands",
      label: t("bidi.metric.commands"),
      value: formatNumber(commandsWritten),
      color: "bg-apricot text-on-apricot",
    },
    {
      id: "events",
      label: t("bidi.metric.events"),
      value: formatNumber(eventsRead),
      color: "bg-sage text-on-sage",
    },
    {
      id: "telemetry",
      label: t("bidi.metric.telemetry"),
      value: formatNumber(telemetryRead),
      color: "bg-sage text-on-sage",
    },
    {
      id: "acks",
      label: t("bidi.metric.acks"),
      value: formatNumber(acksRead),
      color: "bg-lavender text-on-lavender",
    },
  ];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* Main workspace */}
      <div className="min-w-0 space-y-5">
        <Panel>
          <LabIntro
            chapter={t("nav.group.comm")}
            title="Bidirectional Streaming"
            description={t("bidi.description")}
          />

          <div className="my-5">
            <BidirectionalDiagram
              phase={control.phase}
              sessionId={control.frame?.sessionId ?? null}
              commandsWritten={commandsWritten}
              lastSubmitted={control.lastSubmitted}
              recent={control.recent}
            />

            <p className="mt-2 text-xs text-muted">
              {t("bidi.diagramCaption")}
            </p>
          </div>

          {/* Session controls */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={control.active}
              onClick={() => {
                void control.openSession();
              }}
            >
              {t("bidi.openSession")}
            </Button>

            <Button
              variant="secondary"
              disabled={!control.canSend}
              onClick={control.endSession}
            >
              {t("bidi.endSession")}
            </Button>

            <Button
              variant="danger"
              disabled={!control.active}
              onClick={control.cancelSession}
            >
              {t("common.cancel")}
            </Button>

            <span
              role="status"
              className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                control.phase === "open"
                  ? "border-response bg-sage text-on-sage"
                  : control.phase === "error"
                    ? "border-danger-border bg-rose text-on-rose"
                    : "border-line bg-paper text-muted"
              }`}
            >
              {t(phaseLabelKeys[control.phase] ?? "bidi.phase.idle")}
            </span>
          </div>

          {control.error && (
            <div
              role="alert"
              className="mt-4 wrap-break-words rounded-lg border border-danger-border bg-rose p-3.5 text-sm text-on-rose"
            >
              <p className="font-bold">{t("bidi.sessionErrorTitle")}</p>
              <TechnicalDetails detail={control.error} />
            </div>
          )}
        </Panel>

        {/* Robot simulation */}
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{t("bidi.robotControlTitle")}</h3>

            <span className="text-xs text-muted">
              {control.phase === "open"
                ? t("bidi.liveEvents")
                : t("bidi.lastState")}
            </span>
          </div>

          <WarehouseMap robot={robot} live={control.phase === "open"} />

          {/* Robot commands */}
          <div className="mt-5 flex flex-wrap gap-3">
            {controlActions.map((action) => (
              <Button
                key={action}
                variant={
                  action === "Start" || action === "Resume"
                    ? "primary"
                    : "secondary"
                }
                disabled={!control.canSend}
                onClick={() => {
                  control.sendCommand(action);
                }}
              >
                {formatControlAction(action)}
              </Button>
            ))}
          </div>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("bidi.commandsNote")}
          </p>

          {/* Local submission */}
          {control.lastSubmitted && (
            <div className="mt-4 rounded-lg border border-request/40 bg-apricot-soft p-3 text-on-apricot">
              <p className="font-mono text-xs font-bold">
                {t("bidi.lastSubmitted")}
              </p>

              <p className="mt-1.5 text-sm font-semibold">
                {formatControlAction(control.lastSubmitted.action)}
              </p>

              <p className="mt-1 break-all font-mono text-xs opacity-80">
                {control.lastSubmitted.commandId}
              </p>
            </div>
          )}

          {/* Server acknowledgement */}
          {control.lastAck && (
            <div
              className={`mt-3 rounded-lg border p-4 ${
                control.lastAck.accepted
                  ? "border-response bg-sage-soft text-ink"
                  : "border-danger-border bg-rose text-on-rose"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-bold">
                  {t("bidi.serverAck")}
                </p>

                <span
                  className={`rounded-sm px-2 py-0.5 font-mono text-xs font-bold ${
                    control.lastAck.accepted
                      ? "bg-sage text-on-sage"
                      : "bg-surface text-danger-text"
                  }`}
                >
                  {control.lastAck.accepted
                    ? t("bidi.accepted")
                    : t("bidi.rejected")}
                </span>
              </div>

              <p className="mt-2 text-sm font-bold">
                {formatControlAction(control.lastAck.action)}
              </p>

              <TechnicalDetails detail={control.lastAck.detail} />

              <p className="mt-2 break-all font-mono text-xs opacity-80">
                {t("bidi.commandId")}: {control.lastAck.commandId}
              </p>
            </div>
          )}

          {/* Robot state */}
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
        </Panel>

        {/* Recent events */}
        <Panel>
          <h3 className="font-bold">{t("bidi.recentTitle")}</h3>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="p-2">{t("bidi.col.event")}</th>
                  <th className="p-2">{t("bidi.col.kind")}</th>
                  <th className="p-2">{t("bidi.col.detail")}</th>
                  <th className="p-2">{t("bidi.col.state")}</th>
                </tr>
              </thead>

              <tbody>
                {control.recent.map((frame) => (
                  <tr
                    key={`${frame.sessionId}-${frame.grpcEventsRead}`}
                    className="border-b border-line/60"
                  >
                    <td className="p-2 font-mono font-bold">
                      #{formatNumber(frame.grpcEventsRead)}
                    </td>

                    <td className="p-2">
                      <span
                        className={`rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold ${
                          frame.kind === "ack"
                            ? frame.ack?.accepted === false
                              ? "bg-rose text-on-rose"
                              : "bg-lavender text-on-lavender"
                            : "bg-sage text-on-sage"
                        }`}
                      >
                        {frame.kind === "ack"
                          ? t("bidi.kind.ack")
                          : t("bidi.kind.telemetry")}
                      </span>
                    </td>

                    <td className="p-2 font-mono tabular-nums">
                      {frame.ack
                        ? `${formatControlAction(frame.ack.action)}: ${
                            frame.ack.accepted
                              ? t("bidi.acceptedShort")
                              : t("bidi.rejectedShort")
                          }`
                        : formatCoordinates(frame.robot.x, frame.robot.y)}
                    </td>

                    <td className="p-2">
                      {formatRobotStatus(frame.robot.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {control.recent.length === 0 && (
              <p className="py-6 text-center text-xs text-muted">
                {t("bidi.emptyRecent")}
              </p>
            )}
          </div>
        </Panel>

        <LessonSteps kind="bidi" />
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("server.metricsTitle")}
          </h3>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {metrics.map((metric) => (
              <div
                key={metric.id}
                className={`rounded-lg border border-line p-3 ${metric.color}`}
              >
                <p className="text-xs font-medium">{metric.label}</p>

                <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                  {metric.value}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs text-muted">{t("server.lastReported")}</p>

          <p className="mt-3 break-all font-mono text-xs text-muted">
            {t("bidi.sessionId")}: {control.frame?.sessionId ?? "—"}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.protobufContract")}
          </h3>

          <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-paper p-3 font-mono text-xs leading-6 text-ink">
            <code>
              {"rpc ControlRobot (\n  "}
              <span className="rounded-sm bg-apricot px-1 font-bold text-on-apricot">
                stream
              </span>
              {" ControlCommand\n) returns (\n  "}
              <span className="rounded-sm bg-sage px-1 font-bold text-on-sage">
                stream
              </span>
              {" RobotEvent\n);"}
            </code>
          </pre>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.howItWorks")}
          </h3>

          <p className="mt-4 text-sm leading-6 text-muted">
            {t("bidi.howBody")}
          </p>

          <div className="mt-4 rounded-lg border border-line bg-lavender p-3 text-on-lavender">
            <p className="font-mono text-xs font-bold">{t("common.tryThis")}</p>

            <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-5">
              <li>{t("bidi.tryStep1")}</li>
              <li>{t("bidi.tryStep2")}</li>
              <li>{t("bidi.tryStep3")}</li>
              <li>{t("bidi.tryStep4")}</li>
              <li>{t("bidi.tryStep5")}</li>
              <li>{t("bidi.tryStep6")}</li>
              <li>{t("bidi.tryStep7")}</li>
            </ol>
          </div>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("bidi.completionTitle")}
          </h3>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("bidi.completionBody")}
          </p>
        </Panel>
      </aside>
    </div>
  );
}
