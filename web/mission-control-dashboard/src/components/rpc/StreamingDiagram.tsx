import { useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import type { TelemetryPhase } from "../../hooks/useTelemetry";
import RpcScene from "../illustrations/RpcScene";
import { deriveStreamingLaneParams } from "./diagramState";
import { useLiveLane } from "./useLivePacketQueue";

type StreamingDiagramProps = {
  phase: TelemetryPhase;
  runSeq: number;
  streamId: string | null;
  messagesReceived: number;
};

export default function StreamingDiagram({
  phase,
  runSeq,
  streamId,
  messagesReceived,
}: StreamingDiagramProps) {
  const { t, formatNumber } = useI18n();
  const [visualsPaused, setVisualsPaused] = useState(false);

  const lane = deriveStreamingLaneParams(
    phase,
    runSeq,
    streamId,
    messagesReceived,
  );

  const outgoing = useLiveLane({
    eventKey: lane.outgoingEventKey,
    label: "Watch R1",
    tone: "request",
    enabled: lane.active,
    paused: visualsPaused,
    resetScope: lane.resetScope,
  });

  const incoming = useLiveLane({
    eventKey: lane.incomingEventKey,
    label: `#${messagesReceived}`,
    tone: "response",
    enabled: lane.watching,
    paused: visualsPaused,
    resetScope: lane.resetScope,
  });

  return (
    <RpcScene
      mode="live"
      requestLabel={t("unary.diagram.req")}
      responseLabel={t("server.diagram.res", {
        count: formatNumber(messagesReceived),
      })}
      active={lane.active}
      clientFocus={lane.opening}
      serverFocus={lane.watching}
      requestClosed={lane.watching}
      outgoingPackets={outgoing}
      incomingPackets={incoming}
      coalescedNote
      visualsPaused={visualsPaused}
      onToggleVisualsPaused={() => setVisualsPaused((p) => !p)}
      error={phase === "error" ? t("server.streamErrorTitle") : undefined}
    />
  );
}
