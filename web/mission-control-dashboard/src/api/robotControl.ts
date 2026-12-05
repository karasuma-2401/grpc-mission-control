import type { RobotSnapshot } from "./robots";

export type ControlAction = "Start" | "Pause" | "Resume" | "Reset";

export type ControlInput = {
  commandId: string;
  robotId: string;
  action: ControlAction;
};

export type CommandAck = {
  commandId: string;
  action: string;
  accepted: boolean;
  detail: string;
};

export type ControlFrame = {
  sessionId: string;

  grpcCommandsWritten: number;
  grpcEventsRead: number;
  grpcTelemetryRead: number;

  kind: "telemetry" | "ack";

  robot: RobotSnapshot;

  ack: CommandAck | null;
};
