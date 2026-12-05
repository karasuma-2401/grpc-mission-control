import type { ControlFrame } from "../../api/robotControl";

import RpcScene from "../illustrations/RpcScene";

type BidirectionalDiagramProps = {
  active: boolean;
  commandsWritten: number;
  recent: ControlFrame[];
};

export default function BidirectionalDiagram({
  active,
  commandsWritten,
  recent,
}: BidirectionalDiagramProps) {
  const latest = recent[0];

  return (
    <RpcScene
      requestLabel={`ControlCommand · ${commandsWritten} written`}
      responseLabel={`RobotEvent · ${latest?.grpcEventsRead ?? 0} read`}
      active={active}
      outgoing={
        commandsWritten > 0
          ? {
              key: String(commandsWritten),
              label: `Cmd #${commandsWritten}`,
            }
          : undefined
      }
      incoming={
        latest
          ? {
              key: String(latest.grpcEventsRead),

              label:
                latest.kind === "ack"
                  ? `ACK ${latest.ack?.action ?? ""}`
                  : `#${latest.grpcEventsRead}`,

              tone:
                latest.ack?.accepted === false
                  ? "error"
                  : latest.kind === "ack"
                    ? "ack"
                    : "response",
            }
          : undefined
      }
    />
  );
}
