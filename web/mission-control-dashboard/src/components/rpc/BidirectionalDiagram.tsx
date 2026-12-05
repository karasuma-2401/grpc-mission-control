import { useState } from "react";
import type { ControlFrame } from "../../api/robotControl";
import type { ControlPhase } from "../../hooks/useRobotControl";
import { useI18n } from "../../i18n/useI18n";

import RpcScene from "../illustrations/RpcScene";
import { deriveBidirectionalOutgoingLabel } from "./diagramState";
import { useLiveLane } from "./useLivePacketQueue";

type BidirectionalDiagramProps = {
  phase: ControlPhase;
  runSeq: number;
  sessionId: string | null;
  commandsWritten: number;
  recent: ControlFrame[];
};

export default function BidirectionalDiagram({
  phase,
  runSeq,
  sessionId,
  commandsWritten,
  recent,
}: BidirectionalDiagramProps) {
  const { t, formatNumber, formatControlAction } = useI18n();
  const [visualsPaused, setVisualsPaused] = useState(false);

  const latest = recent[0] ?? null;
  const active =
    phase === "connecting" ||
    phase === "waiting" ||
    phase === "open" ||
    phase === "closing";

  const resetScope = active ? `bidi-${runSeq}` : `inactive-${phase}-${runSeq}`;

  const outgoingLabel = deriveBidirectionalOutgoingLabel(
    commandsWritten,
    latest,
    formatControlAction,
    (count) => t("bidi.diagram.cmdPacket", { count }),
  );

  const outgoing = useLiveLane({
    eventKey:
      active && sessionId && commandsWritten > 0
        ? `bidi-cmd-${sessionId}-${commandsWritten}`
        : null,
    label: outgoingLabel,
    tone: "request",
    enabled: active,
    paused: visualsPaused,
    resetScope,
  });

  const incomingTone =
    latest?.ack?.accepted === false
      ? "error"
      : latest?.kind === "ack"
        ? "ack"
        : "response";

  const incomingLabel = latest
    ? latest.kind === "ack"
      ? `ACK ${latest.ack ? formatControlAction(latest.ack.action) : ""}`
      : `#${latest.grpcEventsRead}`
    : "";

  const incoming = useLiveLane({
    eventKey:
      active && sessionId && latest
        ? `bidi-ev-${sessionId}-${latest.grpcEventsRead}`
        : null,
    label: incomingLabel,
    tone: incomingTone,
    enabled: active,
    paused: visualsPaused,
    resetScope,
  });

  return (
    <RpcScene
      mode="live"
      requestLabel={t("bidi.diagram.req", {
        count: formatNumber(commandsWritten),
      })}
      responseLabel={t("bidi.diagram.res", {
        count: formatNumber(latest?.grpcEventsRead ?? 0),
      })}
      active={active}
      clientFocus={phase === "open" && commandsWritten > 0}
      serverFocus={active}
      requestClosed={phase === "closing" || phase === "completed"}
      outgoingPackets={outgoing}
      incomingPackets={incoming}
      coalescedNote
      visualsPaused={visualsPaused}
      onToggleVisualsPaused={() => setVisualsPaused((p) => !p)}
      error={phase === "error" ? t("bidi.sessionErrorTitle") : undefined}
    />
  );
}
