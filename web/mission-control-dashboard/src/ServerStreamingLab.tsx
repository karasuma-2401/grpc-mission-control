import { useState } from "react";

import { startMission, resetMission } from "./api/robots";

import { useTelemetry } from "./hooks/useTelemetry";

import WarehouseMap from "./components/robot/WarehouseMap";
import StreamingDiagram from "./components/rpc/StreamingDiagram";

const primaryButton =
  "rounded-lg border border-ink bg-sage " +
  "px-4 py-2.5 text-sm font-bold shadow-hard " +
  "transition-all hover:-translate-y-0.5 " +
  "active:translate-y-[3px] active:shadow-none " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "disabled:transform-none";

const secondaryButton =
  "rounded-lg border border-ink bg-paper " +
  "px-4 py-2.5 text-sm font-medium " +
  "hover:bg-lavender disabled:opacity-50";

const panelClass =
  "rounded-panel border border-line " + "bg-surface p-5 shadow-paper";

const phaseLabels = {
  idle: "Ready",
  connecting: "Connecting...",
  waiting: "Waiting for first message...",
  watching: "Watching",
  stopped: "Stopped",
  completed: "Stream completed",
  error: "Failed",
};

export default function ServerStreamingLab() {
  const telemetry = useTelemetry();

  const [missionBusy, setMissionBusy] = useState(false);

  const [missionMessage, setMissionMessage] = useState<string | null>(null);

  const [missionError, setMissionError] = useState<string | null>(null);

  const robot = telemetry.frame?.robot ?? null;

  const messagesReceived = telemetry.frame?.grpcMessagesReceived ?? 0;

  async function handleMission(action: "start" | "reset") {
    if (missionBusy) return;

    setMissionBusy(true);
    setMissionMessage(null);
    setMissionError(null);

    try {
      const result =
        action === "start"
          ? await startMission("R1")
          : await resetMission("R1");

      setMissionMessage(
        `Last command: ${action}. ` + `Returned status: ${result.robot.status}`,
      );

      // Do not update the telemetry map using
      // the response of this Unary RPC.
    } catch (error) {
      setMissionError(
        error instanceof Error ? error.message : "Mission command failed.",
      );
    } finally {
      setMissionBusy(false);
    }
  }

  const stats = [
    {
      label: "Robot",
      value: robot?.robotId ?? "—",
    },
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
      label: "State sequence",
      value: robot?.sequence ?? "—",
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
            02. Communication / Server Streaming
          </p>

          <h2 className="mt-2 text-3xl font-bold">Server Streaming</h2>

          <p className="mt-2 text-sm leading-6 text-muted">
            Một yêu cầu mở đầu, nhiều phản hồi liên tục trong cùng một RPC.
          </p>

          <div className="my-5">
            <StreamingDiagram
              watching={telemetry.phase === "watching"}
              messagesReceived={messagesReceived}
            />

            <p className="mt-2 text-xs text-muted">
              Minh họa các response message đã được DemoHost đọc từ native gRPC
              stream.
            </p>
          </div>

          {/* Streaming controls */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={primaryButton}
              disabled={telemetry.active}
              onClick={() => {
                void telemetry.startWatching("R1");
              }}
            >
              Watch Telemetry
            </button>

            <button
              className={secondaryButton}
              disabled={!telemetry.active}
              onClick={telemetry.stopWatching}
            >
              Stop Watching
            </button>

            <span
              role="status"
              className={`rounded-md border
                          border-line px-3 py-2 text-xs ${
                            telemetry.phase === "watching"
                              ? "bg-sage text-sage-dark"
                              : telemetry.phase === "error"
                                ? "bg-rose text-ink"
                                : "bg-paper text-muted"
                          }`}
            >
              {phaseLabels[telemetry.phase]}
            </span>
          </div>

          {telemetry.error && (
            <div
              role="alert"
              className="mt-4 wrap-break-words rounded-lg
                         border border-red-700
                         bg-rose p-3 text-sm"
            >
              {telemetry.error}
            </div>
          )}
        </section>

        {/* Warehouse simulation */}
        <section className={panelClass}>
          <div
            className="mb-4 flex flex-wrap
                          items-center justify-between gap-2"
          >
            <h3 className="font-bold">Warehouse Simulation</h3>

            <span className="text-xs text-muted">
              {telemetry.phase === "watching"
                ? "Live telemetry"
                : "Last observed snapshot"}
            </span>
          </div>

          <WarehouseMap robot={robot} />

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              className={primaryButton}
              disabled={missionBusy}
              onClick={() => {
                void handleMission("start");
              }}
            >
              Start Mission
            </button>

            <button
              className={secondaryButton}
              disabled={missionBusy}
              onClick={() => {
                void handleMission("reset");
              }}
            >
              Reset Mission
            </button>
          </div>

          <p className="mt-3 text-xs leading-5 text-muted">
            Start và Reset sử dụng Unary RPC riêng. Bản đồ chỉ cập nhật khi nhận
            telemetry.
          </p>

          {missionMessage && (
            <p className="mt-3 text-xs text-sage-dark">{missionMessage}</p>
          )}

          {missionError && (
            <p role="alert" className="mt-3 text-sm text-red-800">
              {missionError}
            </p>
          )}

          {/* Robot telemetry stats */}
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
                  className="mt-2 text-lg font-bold
                               tabular-nums"
                >
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-xs text-muted">
            Observed at:{" "}
            {robot
              ? new Date(robot.observedAtUtc).toLocaleTimeString("vi-VN")
              : "—"}
          </p>
        </section>

        {/* Message history */}
        <section className={panelClass}>
          <h3 className="font-bold">Recent gRPC Responses</h3>

          <p className="mt-2 text-xs text-muted">
            Sáu message gần nhất được chuyển từ DemoHost tới dashboard.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead
                className="border-b
                                border-line text-muted"
              >
                <tr>
                  <th className="p-2">Message</th>
                  <th className="p-2">Sequence</th>
                  <th className="p-2">Position</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>

              <tbody>
                {telemetry.recent.map((frame) => (
                  <tr
                    key={frame.grpcMessagesReceived}
                    className="border-b border-line/60"
                  >
                    <td
                      className="p-2 font-bold
                                   text-sage-dark"
                    >
                      #{frame.grpcMessagesReceived}
                    </td>

                    <td className="p-2">{frame.robot.sequence}</td>

                    <td className="p-2">
                      {frame.robot.x.toFixed(1)}, {frame.robot.y.toFixed(1)}
                    </td>

                    <td className="p-2">{frame.robot.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {telemetry.recent.length === 0 && (
              <p
                className="py-6 text-center
                            text-xs text-muted"
              >
                No telemetry received.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Learning sidebar */}
      <aside className="space-y-5">
        <section className={panelClass}>
          <h3 className="text-xs font-bold">STREAM METRICS</h3>

          <div
            className="mt-4 rounded-lg border
                          border-line bg-sage p-4"
          >
            <p className="text-xs text-sage-dark">gRPC messages read</p>

            <p
              className="mt-2 text-4xl font-bold
                          tabular-nums"
            >
              {messagesReceived}
            </p>

            <p className="mt-2 text-xs">Last reported by DemoHost</p>
          </div>

          <p className="mt-4 break-all text-xs text-muted">
            Stream ID: {telemetry.frame?.streamId ?? "—"}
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
              {"rpc WatchTelemetry (\n"}
              {"  RobotRequest\n"}
              {") returns (\n  "}
              <span
                className="rounded-sm bg-lavender
                               font-bold text-purple-900"
              >
                stream
              </span>
              {" RobotState\n);"}
            </code>
          </pre>
        </section>

        <section className={panelClass}>
          <h3 className="text-xs font-bold">HOW IT WORKS</h3>

          <p className="mt-4 text-sm leading-6 text-muted">
            Client mở một gRPC call. Server tiếp tục gửi trạng thái robot qua
            response stream mà không cần client gọi lại RPC.
          </p>

          <div
            className="mt-4 rounded-lg border
                          border-line bg-lavender p-3"
          >
            <p className="text-xs font-bold">TRY THIS</p>

            <ol
              className="mt-2 list-decimal space-y-2
                           pl-4 text-xs leading-5"
            >
              <li>Watch Telemetry.</li>
              <li>Start Mission.</li>
              <li>Stop Watching khi robot đang chạy.</li>
              <li>Watch Telemetry lần nữa.</li>
            </ol>

            <p className="mt-3 text-xs leading-5">
              Robot vẫn tiếp tục hoạt động dù client ngừng theo dõi.
            </p>
          </div>
        </section>
      </aside>
    </div>
  );
}
