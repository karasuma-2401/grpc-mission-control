import { useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import type { TelemetryPhase } from "../../hooks/useTelemetry";
import RpcScene from "../illustrations/RpcScene";
import { useLiveLane } from "./useLivePacketQueue";

type StreamingDiagramProps = {
  phase: TelemetryPhase;
  streamId: string | null;
  messagesReceived: number;
};

export default function StreamingDiagram({
  phase,
  streamId,
  messagesReceived,
}: StreamingDiagramProps) {
  const { t, formatNumber } = useI18n();
  const [visualsPaused, setVisualsPaused] = useState(false);

  const watching = phase === "watching";
  const opening = phase === "connecting" || phase === "waiting";

  const outgoing = useLiveLane({
    eventKey:
      opening || (watching && streamId)
        ? `srv-open-${streamId ?? "connecting"}`
        : null,
    label: "Watch R1",
    tone: "request",
    enabled: opening || watching,
    paused: visualsPaused,
    resetScope: phase === "idle" || phase === "stopped" ? phase : streamId,
  });

  const incoming = useLiveLane({
    eventKey:
      watching && streamId && messagesReceived > 0
        ? `srv-msg-${streamId}-${messagesReceived}`
        : null,
    label: `#${messagesReceived}`,
    tone: "response",
    enabled: watching,
    paused: visualsPaused,
    resetScope: phase === "idle" || phase === "stopped" ? phase : streamId,
  });

  return (
    <RpcScene
      mode="live"
      requestLabel={t("unary.diagram.req")}
      responseLabel={t("server.diagram.res", {
        count: formatNumber(messagesReceived),
      })}
      active={watching || opening}
      clientFocus={opening}
      serverFocus={watching}
      requestClosed={watching}
      outgoingPackets={outgoing}
      incomingPackets={incoming}
      coalescedNote
      visualsPaused={visualsPaused}
      onToggleVisualsPaused={() => setVisualsPaused((p) => !p)}
      error={phase === "error" ? t("server.streamErrorTitle") : undefined}
    />
  );
}
