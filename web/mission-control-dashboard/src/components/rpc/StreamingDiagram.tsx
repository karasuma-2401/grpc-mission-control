import RpcScene from "../illustrations/RpcScene";

type StreamingDiagramProps = {
  watching: boolean;
  messagesReceived: number;
};

export default function StreamingDiagram({
  watching,
  messagesReceived,
}: StreamingDiagramProps) {
  return (
    <RpcScene
      requestLabel="RobotRequest × 1"
      responseLabel={`RobotState · ${messagesReceived} read`}
      active={watching}
      incoming={
        messagesReceived > 0
          ? {
              key: String(messagesReceived),
              label: `#${messagesReceived}`,
            }
          : undefined
      }
    />
  );
}
