import type { ControlAction } from "./api/robotControl";

import { useRobotControl } from "./hooks/useRobotControl";

import WarehouseMap from "./components/robot/WarehouseMap";

import BidirectionalDiagram from "./components/rpc/BidirectionalDiagram";

const panelClass =
  "rounded-panel border border-line " + "bg-surface p-5 shadow-paper";

const primaryButton =
  "rounded-lg border border-ink bg-sage " +
  "px-4 py-2.5 text-sm font-bold shadow-hard " +
  "transition-all hover:-translate-y-0.5 " +
  "active:translate-y-[3px] active:shadow-none " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "rounded-lg border border-ink bg-paper " +
  "px-4 py-2.5 text-sm font-medium " +
  "hover:bg-lavender disabled:opacity-50";

const controlActions: ControlAction[] = ["Start", "Pause", "Resume", "Reset"];

const phaseLabels = {
  idle: "Ready",
  connecting: "Connecting...",
  waiting: "Waiting for first event...",
  open: "Session open",
  closing: "Completing...",
  completed: "Completed",
  cancelled: "Cancelled",
  error: "Failed",
};

export default function BidirectionalStreamingLab() {
  const control = useRobotControl();

  const robot = control.frame?.robot ?? null;

  const commandsWritten = control.frame?.grpcCommandsWritten ?? 0;

  const eventsRead = control.frame?.grpcEventsRead ?? 0;

  const telemetryRead = control.frame?.grpcTelemetryRead ?? 0;

  const acksRead = eventsRead - telemetryRead;

  const stats = [
    {
      label: "Status",
      value: robot?.status ?? "—",
    },
    {
      label: "Position",
      value: robot ? `${robot.x.toFixed(1)}, ${robot.y.toFixed(1)}` : "—",
    },
    {
      label: "Battery",
      value: robot ? `${robot.batteryPercent}%` : "—",
    },
    {
      label: "Speed",
      value: robot ? robot.speed.toFixed(1) : "—",
    },
    {
      label: "Sequence",
      value: robot?.sequence ?? "—",
    },
    {
      label: "Robot",
      value: robot?.robotId ?? "—",
    },
  ];

  const metrics = [
    {
      label: "Commands written",
      value: commandsWritten,
      color: "bg-apricot",
    },
    {
      label: "Events read",
      value: eventsRead,
      color: "bg-sage",
    },
    {
      label: "Telemetry read",
      value: telemetryRead,
      color: "bg-sage",
    },
    {
      label: "ACKs read",
      value: acksRead,
      color: "bg-lavender",
    },
  ];

  return (
    <div
      className="grid gap-5
                    xl:grid-cols-[minmax(0,1fr)_300px]"
    >
      {/* Main workspace */}
      <div className="min-w-0 space-y-5">
        <section className={panelClass}>
          <p className="text-xs font-bold text-muted">
            03. Communication / Bidirectional Streaming
          </p>

          <h2 className="mt-2 text-3xl font-bold">Bidirectional Streaming</h2>

          <p className="mt-2 text-sm leading-6 text-muted">
            Gửi lệnh điều khiển và nhận telemetry liên tục trên cùng một gRPC
            call.
          </p>

          <div className="my-5">
            <BidirectionalDiagram
              active={control.phase === "open" || control.phase === "closing"}
              commandsWritten={commandsWritten}
              recent={control.recent}
            />

            <p className="mt-2 text-xs text-muted">
              Các response block đại diện cho những gRPC event gần nhất đã được
              DemoHost đọc.
            </p>
          </div>

          {/* Session controls */}
          <div
            className="flex flex-wrap
                          items-center gap-3"
          >
            <button
              type="button"
              className={primaryButton}
              disabled={control.active}
              onClick={() => {
                void control.openSession();
              }}
            >
              Open Session
            </button>

            <button
              type="button"
              className={secondaryButton}
              disabled={!control.canSend}
              onClick={control.endSession}
            >
              End Session
            </button>

            <button
              type="button"
              className="rounded-lg border
                         border-red-700 bg-rose
                         px-4 py-2.5 text-sm
                         disabled:opacity-50"
              disabled={!control.active}
              onClick={control.cancelSession}
            >
              Cancel
            </button>

            <span
              role="status"
              className={`rounded-md border border-line
                          px-3 py-2 text-xs ${
                            control.phase === "open"
                              ? "bg-sage text-sage-dark"
                              : control.phase === "error"
                                ? "bg-rose text-ink"
                                : "bg-paper text-muted"
                          }`}
            >
              {phaseLabels[control.phase]}
            </span>
          </div>

          {control.error && (
            <div
              role="alert"
              className="mt-4 wrap-break-words rounded-lg
                         border border-red-700
                         bg-rose p-3 text-sm"
            >
              {control.error}
            </div>
          )}
        </section>

        {/* Robot simulation */}
        <section className={panelClass}>
          <div
            className="mb-4 flex flex-wrap
                          items-center justify-between gap-2"
          >
            <h3 className="font-bold">Robot Control</h3>

            <span className="text-xs text-muted">
              {control.phase === "open" ? "Live events" : "Last observed state"}
            </span>
          </div>

          <WarehouseMap robot={robot} />

          {/* Robot commands */}
          <div className="mt-5 flex flex-wrap gap-3">
            {controlActions.map((action) => (
              <button
                key={action}
                type="button"
                className={
                  action === "Start" || action === "Resume"
                    ? primaryButton
                    : secondaryButton
                }
                disabled={!control.canSend}
                onClick={() => {
                  control.sendCommand(action);
                }}
              >
                {action}
              </button>
            ))}
          </div>

          <p className="mt-3 text-xs leading-5 text-muted">
            Các lệnh đi qua cùng một request stream. Không gọi HTTP API Start
            hoặc Reset riêng.
          </p>

          {/* Local submission */}
          {control.lastSubmitted && (
            <div
              className="mt-4 rounded-lg
                            border border-line
                            bg-apricot/40 p-3"
            >
              <p className="text-xs font-bold">Last submitted command</p>

              <p className="mt-2 text-sm">{control.lastSubmitted.action}</p>

              <p
                className="mt-1 break-all
                            text-xs text-muted"
              >
                {control.lastSubmitted.commandId}
              </p>
            </div>
          )}

          {/* Server acknowledgement */}
          {control.lastAck && (
            <div
              className={`mt-3 rounded-lg border p-4 ${
                control.lastAck.accepted
                  ? "border-sage-dark bg-sage/40"
                  : "border-red-700 bg-rose"
              }`}
            >
              <div
                className="flex flex-wrap
                              items-center
                              justify-between gap-2"
              >
                <p className="text-xs font-bold">SERVER ACK</p>

                <span className="text-xs font-bold">
                  {control.lastAck.accepted ? "ACCEPTED" : "REJECTED"}
                </span>
              </div>

              <p className="mt-2 text-sm font-bold">{control.lastAck.action}</p>

              <p className="mt-1 text-sm">{control.lastAck.detail}</p>

              <p
                className="mt-2 break-all
                            text-xs text-muted"
              >
                Command ID: {control.lastAck.commandId}
              </p>
            </div>
          )}

          {/* Robot state */}
          <dl
            className="mt-5 grid grid-cols-2
                         gap-3 md:grid-cols-3"
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border
                           border-line bg-paper p-3"
              >
                <dt className="text-xs text-muted">{stat.label}</dt>

                <dd
                  className="mt-2 text-lg
                               font-bold tabular-nums"
                >
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Recent events */}
        <section className={panelClass}>
          <h3 className="font-bold">Recent gRPC Events</h3>

          <div className="mt-4 overflow-x-auto">
            <table
              className="w-full
                              text-left text-xs"
            >
              <thead
                className="border-b
                                border-line text-muted"
              >
                <tr>
                  <th className="p-2">Event</th>
                  <th className="p-2">Kind</th>
                  <th className="p-2">Detail</th>
                  <th className="p-2">State</th>
                </tr>
              </thead>

              <tbody>
                {control.recent.map((frame) => (
                  <tr
                    key={frame.grpcEventsRead}
                    className="border-b border-line/60"
                  >
                    <td className="p-2 font-bold">#{frame.grpcEventsRead}</td>

                    <td className="p-2">
                      <span
                        className={`rounded-sm
                                    px-2 py-1 ${
                                      frame.kind === "ack"
                                        ? "bg-lavender"
                                        : "bg-sage"
                                    }`}
                      >
                        {frame.kind === "ack" ? "ACK" : "Telemetry"}
                      </span>
                    </td>

                    <td className="p-2">
                      {frame.ack
                        ? `${frame.ack.action}: ${
                            frame.ack.accepted ? "Accepted" : "Rejected"
                          }`
                        : `${frame.robot.x.toFixed(1)}, ${frame.robot.y.toFixed(
                            1,
                          )}`}
                    </td>

                    <td className="p-2">{frame.robot.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {control.recent.length === 0 && (
              <p
                className="py-6 text-center
                            text-xs text-muted"
              >
                No events received.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <section className={panelClass}>
          <h3 className="text-xs font-bold">STREAM METRICS</h3>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className={`rounded-lg border
                            border-line p-3
                            ${metric.color}`}
              >
                <p className="text-xs">{metric.label}</p>

                <p
                  className="mt-2 text-2xl
                              font-bold tabular-nums"
                >
                  {metric.value}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs text-muted">Last reported by DemoHost.</p>

          <p
            className="mt-3 break-all
                        text-xs text-muted"
          >
            Session ID: {control.frame?.sessionId ?? "—"}
          </p>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">PROTOBUF CONTRACT</h3>

          <pre
            className="mt-4 overflow-x-auto
                          rounded-lg border border-line
                          bg-paper p-3 text-xs leading-6"
          >
            <code>
              {"rpc ControlRobot (\n  "}

              <span
                className="rounded-sm bg-apricot
                               font-bold"
              >
                stream
              </span>

              {" ControlCommand\n) returns (\n  "}

              <span
                className="rounded-sm bg-sage
                               font-bold"
              >
                stream
              </span>

              {" RobotEvent\n);"}
            </code>
          </pre>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">HOW IT WORKS</h3>

          <p className="mt-4 text-sm leading-6 text-muted">
            Client và server có thể gửi message độc lập theo hai chiều trong
            cùng một RPC.
          </p>

          <div
            className="mt-4 rounded-lg border
                          border-line bg-lavender p-3"
          >
            <p className="text-xs font-bold">TRY THIS</p>

            <ol
              className="mt-3 list-decimal
                           space-y-2 pl-4
                           text-xs leading-5"
            >
              <li>Open Session.</li>
              <li>Reset robot về Idle.</li>
              <li>Start và quan sát robot di chuyển.</li>
              <li>Pause robot.</li>
              <li>Quan sát Telemetry Read vẫn tăng.</li>
              <li>Resume robot.</li>
              <li>End Session.</li>
            </ol>
          </div>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">STREAM COMPLETION</h3>

          <p className="mt-3 text-xs leading-5 text-muted">
            End Session hoàn tất chiều gửi và chờ server kết thúc chiều nhận.
            Cancel hủy toàn bộ phiên hiện tại.
          </p>
        </section>
      </aside>
    </div>
  );
}
