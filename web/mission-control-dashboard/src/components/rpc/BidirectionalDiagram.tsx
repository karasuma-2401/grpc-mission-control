import { useState } from "react";
import type { ControlFrame, ControlInput } from "../../api/robotControl";
import { useI18n } from "../../i18n/useI18n";

import RpcScene from "../illustrations/RpcScene";
import { useLiveLane } from "./useLivePacketQueue";

type BidirectionalDiagramProps = {
  phase:
    | "idle"
    | "connecting"
    | "waiting"
    | "open"
    | "closing"
    | "completed"
    | "cancelled"
    | "error";
  sessionId: string | null;
  commandsWritten: number;
  lastSubmitted: ControlInput | null;
  recent: ControlFrame[];
};

export default function BidirectionalDiagram({
  phase,
  sessionId,
  commandsWritten,
  lastSubmitted,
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

  const outgoingLabel = lastSubmitted
    ? formatControlAction(lastSubmitted.action)
    : t("bidi.diagram.cmdPacket", { count: commandsWritten });

  const outgoing = useLiveLane({
    eventKey:
      active && sessionId && commandsWritten > 0
        ? `bidi-cmd-${sessionId}-${commandsWritten}`
        : null,
    label: outgoingLabel,
    tone: "request",
    enabled: active,
    paused: visualsPaused,
    resetScope: active ? sessionId : phase,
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
    resetScope: active ? sessionId : phase,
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
