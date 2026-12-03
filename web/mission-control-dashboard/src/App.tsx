import { useState } from "react";

import { getRobotSnapshot, type SnapshotResult } from "./api/robots";

import LabShell from "./components/layout/LabShell";
import UnaryDiagram from "./components/rpc/UnaryDiagram";
import RobotSnapshotPanel from "./components/robot/RobotSnapshotPanel";

type RpcState =
  | { phase: "idle" }
  | { phase: "pending" }
  | { phase: "success"; result: SnapshotResult }
  | { phase: "error"; message: string };

const statusLabels = {
  idle: "Ready",
  pending: "Requesting...",
  success: "Success",
  error: "Failed",
};

const statusStyles = {
  idle: "border-line bg-paper text-muted",
  pending: "border-ink bg-apricot text-ink",
  success: "border-sage-dark bg-sage text-sage-dark",
  error: "border-red-700 bg-rose text-red-950",
};

export default function App() {
  const [rpcState, setRpcState] = useState<RpcState>({
    phase: "idle",
  });

  const pending = rpcState.phase === "pending";

  const robot = rpcState.phase === "success" ? rpcState.result.robot : null;

  async function handleGetSnapshot() {
    if (pending) return;

    setRpcState({
      phase: "pending",
    });

    try {
      const result = await getRobotSnapshot("R1");

      setRpcState({
        phase: "success",
        result,
      });
    } catch (error) {
      setRpcState({
        phase: "error",
        message:
          error instanceof Error
            ? error.message
            : "Đã xảy ra lỗi chưa xác định.",
      });
    }
  }

  function handleClear() {
    setRpcState({
      phase: "idle",
    });
  }

  return (
    <LabShell>
      <div
        className="grid gap-5
                      xl:grid-cols-[minmax(0,1fr)_300px]"
      >
        {/* Main experiment area */}
        <div className="min-w-0 space-y-5">
          <section
            className="rounded-panel border
                              border-line bg-surface
                              p-5 shadow-paper"
          >
            <p className="text-xs font-semibold text-muted">
              01. Communication / Unary RPC
            </p>

            <h2 className="mt-2 text-3xl font-bold">Unary RPC</h2>

            <p className="mt-2 text-sm leading-6 text-muted">
              Một yêu cầu, một phản hồi. Quan sát cách gRPC Client lấy trạng
              thái hiện tại của robot.
            </p>

            <div className="my-5">
              <UnaryDiagram pending={pending} />

              <p className="mt-2 text-xs text-muted">
                Sơ đồ minh họa giao tiếp native gRPC giữa hai ứng dụng .NET.
              </p>
            </div>

            {/* Action buttons */}
            <div
              className="flex flex-wrap
                            items-center gap-3"
            >
              <button
                type="button"
                onClick={handleGetSnapshot}
                disabled={pending}
                className="rounded-lg border border-ink
                           bg-sage px-5 py-3 text-sm
                           font-bold shadow-hard
                           transition-all
                           hover:-translate-y-0.5
                           active:translate-y-0.75
                           active:shadow-none
                           disabled:cursor-not-allowed
                           disabled:opacity-60
                           disabled:transform-none"
              >
                {pending ? "Requesting..." : "Get Snapshot"}
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={pending}
                className="rounded-lg border border-line
                           bg-paper px-4 py-3 text-sm
                           transition-colors
                           hover:bg-lavender
                           disabled:opacity-50"
              >
                Clear
              </button>

              <span
                role="status"
                className={`rounded-md border px-3 py-2
                            text-xs font-semibold
                            ${statusStyles[rpcState.phase]}`}
              >
                {statusLabels[rpcState.phase]}
              </span>
            </div>

            {/* Actual error */}
            {rpcState.phase === "error" && (
              <div
                role="alert"
                className="mt-5 wrap-break-words rounded-lg
                           border border-red-700 bg-rose
                           p-4 text-sm text-red-950"
              >
                <p className="font-bold">Request failed</p>

                <p className="mt-2">{rpcState.message}</p>
              </div>
            )}

            {/* Actual successful response */}
            {rpcState.phase === "success" && (
              <div
                className="mt-5 rounded-lg border
                              border-sage-dark bg-sage/40
                              p-4 text-sm"
              >
                <p className="font-bold text-sage-dark">
                  Snapshot received successfully
                </p>

                <p className="mt-1 text-xs">
                  DemoHost HTTP response: {rpcState.result.httpStatus}
                </p>
              </div>
            )}
          </section>

          <RobotSnapshotPanel robot={robot} />
        </div>

        {/* Explanation sidebar */}
        <aside className="space-y-5">
          {/* How it works */}
          <section
            className="rounded-panel border
                              border-line bg-surface
                              p-5 shadow-paper"
          >
            <h3 className="text-xs font-bold tracking-wider">HOW IT WORKS</h3>

            <h4 className="mt-4 text-lg font-bold">Một cuộc gọi đơn giản</h4>

            <p className="mt-3 text-sm leading-6 text-muted">
              Client gửi RobotRequest chứa ID của robot. Server xử lý và trả về
              một RobotState.
            </p>

            <p className="mt-3 text-sm leading-6 text-muted">
              Khi lời gọi hoàn thành, client không tự động nhận thêm trạng thái
              mới.
            </p>

            <div
              className="mt-4 rounded-lg
                            border border-line
                            bg-lavender p-3"
            >
              <p className="text-xs font-bold">KEY TAKEAWAY</p>

              <p className="mt-2 text-xs leading-5">
                Unary RPC là mô hình request-response, phù hợp với các thao tác
                lấy hoặc cập nhật dữ liệu trong một lần gọi.
              </p>
            </div>
          </section>

          {/* Protobuf contract */}
          <section
            className="rounded-panel border
                              border-line bg-surface
                              p-5 shadow-paper"
          >
            <h3 className="text-xs font-bold tracking-wider">
              PROTOBUF CONTRACT
            </h3>

            <p className="mt-3 text-xs text-muted">Robot.proto</p>

            <pre
              className="mt-3 overflow-x-auto
                            rounded-lg border border-line
                            bg-paper p-3 text-xs leading-6"
            >
              <code>
                <span className="text-purple-800">rpc</span>
                {" GetRobotSnapshot (\n"}
                {"  RobotRequest\n"}
                {") "}
                <span className="text-purple-800">returns</span>
                {" (\n"}
                {"  RobotState\n"}
                {");"}
              </code>
            </pre>
          </section>

          {/* Expected messages */}
          <section
            className="rounded-panel border
                              border-line bg-surface
                              p-5 shadow-paper"
          >
            <h3 className="text-xs font-bold tracking-wider">
              EXPECTED MESSAGES
            </h3>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div
                className="rounded-lg border
                              border-line bg-apricot p-3"
              >
                <p className="text-xs">Request</p>

                <p className="mt-2 text-3xl font-bold">1</p>
              </div>

              <div
                className="rounded-lg border
                              border-line bg-sage p-3"
              >
                <p className="text-xs">Response</p>

                <p className="mt-2 text-3xl font-bold">1</p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-muted">
              Số message theo mô hình Unary khi thành công, không phải bộ đếm
              network thực tế.
            </p>
          </section>

          {/* Architecture */}
          <section
            className="rounded-panel border
                              border-line bg-surface
                              p-5 shadow-paper"
          >
            <h3 className="text-xs font-bold tracking-wider">ARCHITECTURE</h3>

            <div className="mt-4 space-y-2 text-center">
              <div
                className="rounded-lg border
                              border-line bg-paper p-3
                              text-xs"
              >
                React Dashboard
              </div>

              <p className="text-xs text-muted">↓ HTTP / JSON</p>

              <div
                className="rounded-lg border
                              border-line bg-paper p-3
                              text-xs"
              >
                ASP.NET Core DemoHost
              </div>

              <p className="text-xs font-bold text-sage-dark">
                ↓ gRPC / HTTP/2
              </p>

              <div
                className="rounded-lg border
                              border-line bg-paper p-3
                              text-xs"
              >
                ASP.NET Core DemoService
              </div>
            </div>
          </section>
        </aside>
      </div>
    </LabShell>
  );
}
