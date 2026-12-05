import type { RobotSnapshot } from "../../api/robots";
import { useI18n } from "../../i18n/useI18n";

type WarehouseMapProps = {
  robot: RobotSnapshot | null;
  live?: boolean;
};

type Point = [number, number];

function project(x: number, y: number): Point {
  return [240 + 3 * (x - y), 24 + 1.65 * (x + y)];
}

function polygon(points: Point[]) {
  return points.map((p) => p.join(",")).join(" ");
}

function IsoBox({
  x,
  y,
  width,
  depth,
  height,
}: {
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
}) {
  const a = project(x, y);
  const b = project(x + width, y);
  const c = project(x + width, y + depth);
  const d = project(x, y + depth);

  const raise = ([px, py]: Point): Point => [px, py - height];

  return (
    <g stroke="var(--mc-control-border)" strokeWidth="1" strokeLinejoin="round">
      <polygon
        points={polygon([d, c, raise(c), raise(d)])}
        fill="var(--mc-scene-side)"
      />
      <polygon
        points={polygon([b, c, raise(c), raise(b)])}
        fill="var(--mc-scene-front)"
      />
      <polygon
        points={polygon([raise(a), raise(b), raise(c), raise(d)])}
        fill="var(--mc-scene-shelf-top)"
      />
    </g>
  );
}

// Mirrors RobotEngine.Route in MissionControl.DemoService/Simulation/RobotEngine.cs
const route: Point[] = [
  [20, 30],
  [80, 30],
  [80, 48],
  [20, 48],
];

const shelves = [30, 45, 60]
  .flatMap((x) => [8, 36].map((y) => ({ x, y })))
  .sort((a, b) => a.x + a.y - (b.x + b.y));

export default function WarehouseMap({
  robot,
  live = false,
}: WarehouseMapProps) {
  const { t, formatCoordinates, formatRobotStatus } = useI18n();

  const position = robot ? project(robot.x, robot.y) : null;
  const smooth = live && robot?.status === "Moving";
  const isPaused = robot?.status === "Paused";
  const isMoving = robot?.status === "Moving";

  const ground = [
    project(0, 0),
    project(100, 0),
    project(100, 60),
    project(0, 60),
  ];

  const ariaLabel = robot
    ? t("warehouse.ariaRobot", {
        robotId: robot.robotId,
        coords: formatCoordinates(robot.x, robot.y),
        status: formatRobotStatus(robot.status),
      })
    : t("warehouse.ariaEmpty");

  return (
    <figure className="overflow-hidden rounded-panel border border-line bg-paper">
      <svg
        viewBox="0 0 600 330"
        className="block w-full font-mono"
        role="img"
        aria-label={ariaLabel}
      >
        <polygon
          points={polygon(ground)}
          fill="var(--mc-scene-top)"
          stroke="var(--mc-control-border)"
          strokeWidth="1.3"
        />

        {/* Isometric warehouse floor grid */}
        {Array.from({ length: 11 }, (_, i) => {
          const [x1, y1] = project(i * 10, 0);
          const [x2, y2] = project(i * 10, 60);

          return (
            <line
              key={`x-${i}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--mc-scene-side)"
              strokeWidth="0.75"
            />
          );
        })}

        {Array.from({ length: 7 }, (_, i) => {
          const [x1, y1] = project(0, i * 10);
          const [x2, y2] = project(100, i * 10);

          return (
            <line
              key={`y-${i}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--mc-scene-side)"
              strokeWidth="0.75"
            />
          );
        })}

        {/* Mission route */}
        <polyline
          points={polygon(route.map(([x, y]) => project(x, y)))}
          fill="none"
          stroke="var(--mc-response)"
          strokeWidth="2.2"
          strokeDasharray="6 4"
        />

        {route.map(([x, y], i) => {
          const [px, py] = project(x, y);
          const waypointLabel =
            i === 0
              ? t("warehouse.startWaypoint")
              : i === 3
                ? t("warehouse.destWaypoint")
                : `P${i}`;

          return (
            <g key={`wp-${i}`}>
              <circle
                cx={px}
                cy={py}
                r="5.5"
                fill={i === 0 ? "var(--mc-apricot)" : "var(--mc-sage)"}
                stroke="var(--mc-ink)"
                strokeWidth="1.2"
              />

              <text
                x={px}
                y={py + 19}
                fontSize="9"
                fontWeight="bold"
                textAnchor="middle"
                fill="var(--mc-muted)"
              >
                {waypointLabel}
              </text>
            </g>
          );
        })}

        {shelves.map((shelf) => (
          <IsoBox
            key={`${shelf.x}-${shelf.y}`}
            x={shelf.x}
            y={shelf.y}
            width={10}
            depth={7}
            height={22}
          />
        ))}

        {/* Robot positioned strictly from latest observed backend snapshot */}
        {robot && position && (
          <g
            className={
              smooth
                ? "motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-linear"
                : ""
            }
            style={{
              transform: `translate(${position[0]}px, ${position[1]}px)`,
              transformOrigin: "0 0",
              transformBox: "view-box",
            }}
            stroke="var(--mc-ink)"
            strokeLinejoin="round"
          >
            <ellipse
              cy="4"
              rx="22"
              ry="10"
              fill="var(--mc-scene-shadow)"
              opacity="var(--mc-scene-shadow-opacity)"
              stroke="none"
            />

            {live && isMoving && (
              <ellipse
                cy="3"
                rx="26"
                ry="12"
                fill="none"
                stroke="var(--mc-response)"
                strokeWidth="1.6"
                className="node-halo-pulse"
              />
            )}

            <path
              d="M-16 -9 L0 -18 L16 -9 L0 0 Z"
              fill={isPaused ? "var(--mc-apricot)" : "var(--mc-sage)"}
            />

            <path
              d="M-16 -9 L0 0 V10 L-16 1 Z"
              fill={
                isPaused
                  ? "var(--mc-scene-robot-paused-left)"
                  : "var(--mc-scene-robot-left)"
              }
            />

            <path
              d="M0 0 L16 -9 V1 L0 10 Z"
              fill={
                isPaused
                  ? "var(--mc-scene-robot-paused-right)"
                  : "var(--mc-scene-robot-right)"
              }
            />

            <path d="M-6 -9L0 -12.5L6 -9L0 -5.5Z" fill="var(--mc-ink)" />

            <text
              y="-24"
              textAnchor="middle"
              fontSize="12"
              fontWeight="bold"
              fill="var(--mc-ink)"
              stroke="none"
            >
              {robot.robotId}
            </text>
          </g>
        )}
      </svg>

      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2.5 font-mono text-xs text-muted">
        <span>
          {t("warehouse.captionPrefix", { robotId: robot?.robotId ?? "R1" })}
        </span>

        <span>
          {robot
            ? live
              ? t("warehouse.liveState")
              : t("warehouse.lastState")
            : t("warehouse.noTelemetry")}
        </span>
      </figcaption>
    </figure>
  );
}
