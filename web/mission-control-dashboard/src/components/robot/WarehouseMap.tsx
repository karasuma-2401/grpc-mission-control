import type { RobotSnapshot } from "../../api/robots";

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
  top,
}: {
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
  top: string;
}) {
  const a = project(x, y);
  const b = project(x + width, y);
  const c = project(x + width, y + depth);
  const d = project(x, y + depth);

  const raise = ([px, py]: Point): Point => [px, py - height];

  return (
    <g stroke="#817464" strokeWidth="1" strokeLinejoin="round">
      <polygon points={polygon([d, c, raise(c), raise(d)])} fill="#c6baa8" />

      <polygon points={polygon([b, c, raise(c), raise(b)])} fill="#b4ab9d" />

      <polygon
        points={polygon([raise(a), raise(b), raise(c), raise(d)])}
        fill={top}
      />
    </g>
  );
}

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
  const position = robot ? project(robot.x, robot.y) : null;

  const smooth = live && robot?.status === "Moving";

  const ground = [
    project(0, 0),
    project(100, 0),
    project(100, 60),
    project(0, 60),
  ];

  return (
    <figure
      className="overflow-hidden
                       rounded-panel border
                       border-line bg-paper"
    >
      <svg
        viewBox="0 0 600 330"
        className="block w-full font-mono"
        role="img"
        aria-label={
          robot
            ? `Robot ${robot.robotId}: ${robot.x}, ${robot.y}`
            : "Warehouse without observed robot data"
        }
      >
        <polygon
          points={polygon(ground)}
          fill="#e7ded0"
          stroke="#817464"
          strokeWidth="1.3"
        />

        {/* Grid */}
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
              stroke="#c6baa8"
              strokeWidth=".7"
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
              stroke="#c6baa8"
              strokeWidth=".7"
            />
          );
        })}

        {/* Mission route */}
        <polyline
          points={polygon(route.map(([x, y]) => project(x, y)))}
          fill="none"
          stroke="var(--color-response)"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {route.map(([x, y], i) => {
          const [px, py] = project(x, y);

          return (
            <g key={i}>
              <circle
                cx={px}
                cy={py}
                r="5"
                fill={i === 0 ? "var(--color-apricot)" : "var(--color-sage)"}
                stroke="var(--color-ink)"
              />

              <text
                x={px}
                y={py + 19}
                fontSize="9"
                textAnchor="middle"
                fill="var(--color-muted)"
              >
                {i === 0 ? "START" : i === 3 ? "DESTINATION" : `P${i}`}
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
            top="#f0e6d8"
          />
        ))}

        {/* Robot from the latest observed state */}
        {robot && position && (
          <g
            className={
              smooth
                ? "motion-safe:transition-transform " +
                  "motion-safe:duration-200 " +
                  "motion-safe:ease-linear"
                : ""
            }
            style={{
              transform: `translate(${position[0]}px, ${position[1]}px)`,
              transformOrigin: "0 0",
              transformBox: "view-box",
            }}
            stroke="var(--color-ink)"
            strokeLinejoin="round"
          >
            <ellipse
              cy="3"
              rx="22"
              ry="10"
              fill="#27251f"
              opacity=".13"
              stroke="none"
            />

            <path
              d="M-16 -9 L0 -18 L16 -9 L0 0 Z"
              fill={
                robot.status === "Paused"
                  ? "var(--color-apricot)"
                  : "var(--color-sage)"
              }
            />

            <path d="M-16 -9 L0 0 V10 L-16 1 Z" fill="#a9c987" />

            <path d="M0 0 L16 -9 V1 L0 10 Z" fill="#93b96e" />

            <path d="M-6 -9L0 -12.5L6 -9L0 -5.5Z" fill="var(--color-ink)" />

            <text
              y="-25"
              textAnchor="middle"
              fontSize="12"
              fontWeight="bold"
              fill="var(--color-ink)"
              stroke="none"
            >
              {robot.robotId}
            </text>
          </g>
        )}
      </svg>

      <figcaption
        className="flex flex-wrap
                             justify-between gap-2
                             border-t border-line
                             bg-surface px-4 py-3
                             font-mono text-xs
                             text-muted"
      >
        <span>WAREHOUSE · R1</span>

        <span>
          {robot
            ? live
              ? "Live observed state"
              : "Last observed state"
            : "No telemetry"}
        </span>
      </figcaption>
    </figure>
  );
}
