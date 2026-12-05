import { useState } from "react";

import { getRobotSnapshot, type SnapshotResult } from "./api/robots";
import { useI18n } from "./i18n/useI18n";
import type { TranslationKey } from "./i18n/messages";

import UnaryDiagram from "./components/rpc/UnaryDiagram";
import RobotSnapshotPanel from "./components/robot/RobotSnapshotPanel";
import Button from "./components/ui/Button";
import LabIntro from "./components/ui/LabIntro";
import Panel from "./components/ui/Panel";
import TechnicalDetails from "./components/ui/TechnicalDetails";
import LessonSteps from "./components/learning/LessonSteps";

type RpcState =
  | { phase: "idle" }
  | { phase: "pending" }
  | { phase: "success"; result: SnapshotResult }
  | { phase: "error"; rawDetail: string | null };

const statusLabelKeys: Record<RpcState["phase"], TranslationKey> = {
  idle: "unary.status.idle",
  pending: "unary.status.pending",
  success: "unary.status.success",
  error: "unary.status.error",
};

const statusStyles: Record<RpcState["phase"], string> = {
  idle: "border-line bg-paper text-muted",
  pending: "border-request bg-apricot text-on-apricot",
  success: "border-response bg-sage text-on-sage",
  error: "border-danger-border bg-rose text-on-rose",
};

export default function UnaryLab() {
  const { t, formatNumber } = useI18n();
  const [rpcState, setRpcState] = useState<RpcState>({ phase: "idle" });
  const [attemptId, setAttemptId] = useState(0);

  const pending = rpcState.phase === "pending";
  const robot = rpcState.phase === "success" ? rpcState.result.robot : null;

  async function handleGetSnapshot() {
    if (pending) return;

    setAttemptId((n) => n + 1);
    setRpcState({ phase: "pending" });

    try {
      const result = await getRobotSnapshot("R1");
      setRpcState({ phase: "success", result });
    } catch (error) {
      setRpcState({
        phase: "error",
        rawDetail: error instanceof Error ? error.message : null,
      });
    }
  }

  function handleClear() {
    setRpcState({ phase: "idle" });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* Main experiment area */}
      <div className="min-w-0 space-y-5">
        <Panel>
          <LabIntro
            chapter={t("nav.group.comm")}
            title="Unary RPC"
            description={t("unary.description")}
          />

          <div className="my-5">
            <UnaryDiagram phase={rpcState.phase} attemptId={attemptId} />

            <p className="mt-2 text-xs text-muted">
              {t("unary.diagramCaption")}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleGetSnapshot} disabled={pending}>
              {pending ? t("unary.requesting") : t("unary.getSnapshot")}
            </Button>

            <Button
              variant="secondary"
              onClick={handleClear}
              disabled={pending}
            >
              {t("common.clear")}
            </Button>

            <span
              role="status"
              className={`rounded-md border px-3 py-2 text-xs font-semibold ${statusStyles[rpcState.phase]}`}
            >
              {t(statusLabelKeys[rpcState.phase])}
            </span>
          </div>

          {/* Actual error */}
          {rpcState.phase === "error" && (
            <div
              role="alert"
              className="mt-5 wrap-break-words rounded-lg border border-danger-border bg-rose p-4 text-sm text-on-rose"
            >
              <p className="font-bold">{t("unary.errorTitle")}</p>
              <p className="mt-1.5 text-xs leading-5">
                {t("unary.errorSummary")}
              </p>
              <TechnicalDetails
                detail={rpcState.rawDetail ?? t("common.unknownError")}
              />
            </div>
          )}

          {/* Actual successful response */}
          {rpcState.phase === "success" && (
            <div className="mt-5 rounded-lg border border-response bg-sage-soft p-4 text-sm text-ink">
              <p className="font-bold text-response-text">
                {t("unary.successTitle")}
              </p>

              <p className="mt-1 text-xs text-muted">
                {t("unary.httpStatus", { status: rpcState.result.httpStatus })}
              </p>
            </div>
          )}
        </Panel>

        <RobotSnapshotPanel robot={robot} />

        <LessonSteps kind="unary" />
      </div>

      {/* Explanation sidebar */}
      <aside className="space-y-5">
        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.howItWorks")}
          </h3>

          <h4 className="mt-4 text-lg font-bold">{t("unary.howTitle")}</h4>

          <p className="mt-3 text-sm leading-6 text-muted">
            {t("unary.howBody1")}
          </p>

          <p className="mt-3 text-sm leading-6 text-muted">
            {t("unary.howBody2")}
          </p>

          <div className="mt-4 rounded-lg border border-line bg-lavender p-3 text-on-lavender">
            <p className="font-mono text-xs font-bold">
              {t("common.keyTakeaway")}
            </p>

            <p className="mt-2 text-xs leading-5">{t("unary.takeaway")}</p>
          </div>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.protobufContract")}
          </h3>

          <p className="mt-3 font-mono text-xs text-muted">robot.proto</p>

          <pre className="mt-3 overflow-x-auto rounded-lg border border-line bg-paper p-3 font-mono text-xs leading-6 text-ink">
            <code>
              <span className="font-bold text-code-keyword">rpc</span>
              {" GetRobotSnapshot (\n  RobotRequest\n) "}
              <span className="font-bold text-code-keyword">returns</span>
              {" (\n  RobotState\n);"}
            </code>
          </pre>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("unary.expectedTitle")}
          </h3>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-line bg-apricot p-3 text-on-apricot">
              <p className="text-xs font-semibold">{t("common.request")}</p>
              <p className="mt-2 font-mono text-3xl font-bold">
                {formatNumber(1)}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-sage p-3 text-on-sage">
              <p className="text-xs font-semibold">{t("common.response")}</p>
              <p className="mt-2 font-mono text-3xl font-bold">
                {formatNumber(1)}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-muted">
            {t("unary.expectedNote")}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-mono text-xs font-bold tracking-wider text-muted">
            {t("common.architecture")}
          </h3>

          <div className="mt-4 space-y-2 text-center font-mono">
            <div className="rounded-lg border border-line bg-paper p-3 text-xs">
              React Dashboard
            </div>

            <p className="text-xs text-muted">↓ HTTP / JSON</p>

            <div className="rounded-lg border border-line bg-paper p-3 text-xs">
              ASP.NET Core DemoHost
            </div>

            <p className="text-xs font-bold text-response-text">
              ↓ gRPC / HTTP/2
            </p>

            <div className="rounded-lg border border-line bg-paper p-3 text-xs">
              ASP.NET Core DemoService
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
