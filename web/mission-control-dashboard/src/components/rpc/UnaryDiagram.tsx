import RpcScene from "../illustrations/RpcScene";

type UnaryDiagramProps = {
  phase: "idle" | "pending" | "success" | "error";
};

export default function UnaryDiagram({ phase }: UnaryDiagramProps) {
  return (
    <RpcScene
      requestLabel="RobotRequest × 1"
      responseLabel="RobotState × 1"
      active={phase === "pending"}
      outgoing={
        phase === "pending"
          ? {
              key: "unary-request",
              label: "Requested",
            }
          : undefined
      }
      incoming={
        phase === "success"
          ? {
              key: "unary-response",
              label: "Snapshot",
            }
          : undefined
      }
      error={phase === "error" ? "Request failed" : undefined}
    />
  );
}
