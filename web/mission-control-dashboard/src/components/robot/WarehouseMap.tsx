import type { RobotSnapshot } from "../../api/robots";

type WarehouseMapProps = {
  robot: RobotSnapshot | null;
};

export default function WarehouseMap({ robot }: WarehouseMapProps) {
  return (
    <svg
      viewBox="0 0 100 60"
      className="block w-full rounded-panel
                 border border-line bg-paper"
      role="img"
      aria-label={
        robot
          ? `Robot R1 at ${robot.x}, ${robot.y}`
          : "Warehouse map without telemetry"
      }
    >
      <defs>
        <pattern
          id="warehouse-grid-p2"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M5 0 H0 V5"
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="0.2"
          />
        </pattern>
      </defs>

      {/* Background grid */}
      <rect width="100" height="60" fill="url(#warehouse-grid-p2)" />

      {/* Warehouse shelves */}
      {[30, 45, 60].flatMap((x) =>
        [8, 36].map((y) => (
          <g key={`${x}-${y}`} stroke="#817464" strokeWidth="0.3">
            {/* Shelf depth */}
            <rect
              x={x}
              y={y + 1}
              width="10"
              height="7"
              rx="0.7"
              fill="#d5c6af"
            />

            {/* Shelf surface */}
            <rect x={x} y={y} width="10" height="7" rx="0.7" fill="#e7ded0" />

            {/* Shelf compartments */}
            <path
              d={`M${x + 3.3} ${y} v7
                  M${x + 6.6} ${y} v7`}
              fill="none"
            />
          </g>
        )),
      )}

      {/* Predefined mission route */}
      <path
        d="M20 30 H80 V48 H20"
        fill="none"
        stroke="#658c43"
        strokeWidth="0.5"
        strokeDasharray="1.5 1.5"
      />

      {/* Start */}
      <circle
        cx="20"
        cy="30"
        r="2"
        fill="var(--color-apricot)"
        stroke="var(--color-ink)"
        strokeWidth="0.4"
      />

      <text
        x="20"
        y="24"
        fontSize="2.5"
        textAnchor="middle"
        fill="var(--color-muted)"
      >
        START
      </text>

      {/* Destination */}
      <rect
        x="17"
        y="45"
        width="6"
        height="6"
        rx="1"
        fill="var(--color-sage)"
        stroke="var(--color-ink)"
        strokeWidth="0.4"
      />

      <text
        x="20"
        y="56"
        textAnchor="middle"
        fontSize="2.5"
        fill="var(--color-muted)"
      >
        DESTINATION
      </text>

      {/* Robot position from real telemetry */}
      {robot && (
        <g transform={`translate(${robot.x} ${robot.y})`}>
          <circle r="4.5" fill="var(--color-sage)" opacity="0.5" />

          <rect
            x="-3"
            y="-2"
            width="6"
            height="5"
            rx="1"
            fill="#a9c987"
            stroke="var(--color-ink)"
            strokeWidth="0.4"
          />

          <rect
            x="-3"
            y="-3"
            width="6"
            height="5"
            rx="1"
            fill="var(--color-sage)"
            stroke="var(--color-ink)"
            strokeWidth="0.4"
          />

          <rect
            x="-1.3"
            y="-1.8"
            width="2.6"
            height="2.6"
            rx="0.4"
            fill="var(--color-ink)"
          />

          <text
            y="-5.5"
            textAnchor="middle"
            fontSize="3"
            fontWeight="bold"
            fill="var(--color-ink)"
          >
            {robot.robotId}
          </text>
        </g>
      )}
    </svg>
  );
}
