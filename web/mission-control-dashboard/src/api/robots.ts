export type RobotSnapshot = {
  robotId: string;
  x: number;
  y: number;
  speed: number;
  batteryPercent: number;
  status: string;
  sequence: number;
  observedAtUtc: string;
};

export type SnapshotResult = {
  robot: RobotSnapshot;
  httpStatus: number;
};

export type TelemetryFrame = {
  streamId: string;
  grpcMessagesReceived: number;
  robot: RobotSnapshot;
};

type ApiProblem = {
  title?: string;
  detail?: string;
};

async function requestSnapshot(
  path: string,
  method: "GET" | "POST",
): Promise<SnapshotResult> {
  const response = await fetch(path, {
    method,
    cache: "no-store",

    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const problem = (await response
      .json()
      .catch(() => null)) as ApiProblem | null;

    const message = [problem?.title, problem?.detail]
      .filter(Boolean)
      .join(": ");

    throw new Error(`HTTP ${response.status}: ${message || "Request failed."}`);
  }

  return {
    robot: (await response.json()) as RobotSnapshot,
    httpStatus: response.status,
  };
}

export function getRobotSnapshot(robotId: string): Promise<SnapshotResult> {
  return requestSnapshot(`/api/robots/${encodeURIComponent(robotId)}`, "GET");
}

export function startMission(robotId: string): Promise<SnapshotResult> {
  return requestSnapshot(
    `/api/robots/${encodeURIComponent(robotId)}/mission/start`,
    "POST",
  );
}

export function resetMission(robotId: string): Promise<SnapshotResult> {
  return requestSnapshot(
    `/api/robots/${encodeURIComponent(robotId)}/mission/reset`,
    "POST",
  );
}
