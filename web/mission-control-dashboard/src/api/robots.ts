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

type ApiProblem = {
  title?: string;
  detail?: string;
};

export async function getRobotSnapshot(
  robotId: string,
): Promise<SnapshotResult> {
  const response = await fetch(`/api/robots/${encodeURIComponent(robotId)}`, {
    method: "GET",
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

    throw new Error(
      `HTTP ${response.status}: ${
        message || "Không thể lấy trạng thái robot."
      }`,
    );
  }

  const robot = (await response.json()) as RobotSnapshot;

  return {
    robot,
    httpStatus: response.status,
  };
}
