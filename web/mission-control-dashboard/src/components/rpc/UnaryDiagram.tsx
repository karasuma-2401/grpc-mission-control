import { useI18n } from "../../i18n/useI18n";
import RpcScene from "../illustrations/RpcScene";
import { useLiveLane } from "./useLivePacketQueue";

type UnaryDiagramProps = {
  phase: "idle" | "pending" | "success" | "error";
  attemptId: number;
};

export default function UnaryDiagram({ phase, attemptId }: UnaryDiagramProps) {
  const { t } = useI18n();

  const outgoing = useLiveLane({
    eventKey:
      phase === "pending" && attemptId > 0 ? `unary-req-${attemptId}` : null,
    label: t("unary.diagram.packetOut"),
    tone: "request",
    enabled: phase === "pending",
    resetScope: phase === "idle" ? "idle" : "active",
  });

  const incoming = useLiveLane({
    eventKey:
      phase === "success" && attemptId > 0 ? `unary-res-${attemptId}` : null,
    label: t("unary.diagram.packetIn"),
    tone: "response",
    enabled: phase === "success",
    resetScope: phase === "idle" ? "idle" : "active",
  });

  return (
    <RpcScene
      mode="live"
      requestLabel={t("unary.diagram.req")}
      responseLabel={t("unary.diagram.res")}
      active={phase === "pending"}
      clientFocus={phase === "pending" || phase === "success"}
      serverFocus={phase === "success"}
      outgoingPackets={outgoing}
      incomingPackets={incoming}
      error={phase === "error" ? t("unary.errorTitle") : undefined}
    />
  );
}
