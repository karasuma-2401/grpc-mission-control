import type { ControlFrame } from "../../api/robotControl";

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
  const messages = recent.slice(0, 4);

  return (
    <svg
      viewBox="0 0 600 230"
      className="block w-full rounded-panel
                 border border-line bg-paper"
      role="img"
      aria-label="Bidirectional gRPC request and response streams"
    >
      <defs>
        <pattern
          id="bidi-grid"
          width="32"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 10 L16 0 L32 10 L16 20 Z"
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="0.6"
          />
        </pattern>

        <marker
          id="bidi-request-arrow"
          markerWidth="7"
          markerHeight="7"
          refX="6"
          refY="3.5"
          orient="auto"
        >
          <path d="M0 0 L7 3.5 L0 7 Z" fill="#a76127" />
        </marker>

        <marker
          id="bidi-response-arrow"
          markerWidth="7"
          markerHeight="7"
          refX="6"
          refY="3.5"
          orient="auto"
        >
          <path d="M0 0 L7 3.5 L0 7 Z" fill="#658c43" />
        </marker>
      </defs>

      <rect width="600" height="230" fill="url(#bidi-grid)" />

      {/* Client and server */}
      <rect
        x="14"
        y="48"
        width="125"
        height="130"
        rx="10"
        fill="var(--color-surface)"
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />

      <rect
        x="461"
        y="48"
        width="125"
        height="130"
        rx="10"
        fill="var(--color-lavender)"
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />

      <g fill="var(--color-ink)" textAnchor="middle">
        <text x="76" y="98" fontSize="14" fontWeight="bold">
          DemoHost
        </text>

        <text x="76" y="119" fontSize="11">
          gRPC Client
        </text>

        <text x="523" y="98" fontSize="14" fontWeight="bold">
          DemoService
        </text>

        <text x="523" y="119" fontSize="11">
          gRPC Server
        </text>
      </g>

      {/* Request stream */}
      <text x="300" y="31" textAnchor="middle" fontSize="12" fill="#a76127">
        stream ControlCommand
      </text>

      <path
        d="M147 85 H453"
        stroke="#a76127"
        strokeWidth="2"
        strokeDasharray={active ? undefined : "6 4"}
        markerEnd="url(#bidi-request-arrow)"
      />

      <rect
        x="230"
        y="73"
        width="140"
        height="24"
        rx="5"
        fill="var(--color-apricot)"
        stroke="#a76127"
      />

      <text
        x="300"
        y="89"
        fontSize="11"
        textAnchor="middle"
        fill="var(--color-ink)"
      >
        {commandsWritten} written
      </text>

      {/* Response stream */}
      <path
        d="M453 145 H147"
        stroke="#658c43"
        strokeWidth="2"
        strokeDasharray={active ? undefined : "6 4"}
        markerEnd="url(#bidi-response-arrow)"
      />

      {messages.map((frame, index) => (
        <g key={frame.grpcEventsRead}>
          <rect
            x={165 + index * 68}
            y="132"
            width="54"
            height="26"
            rx="5"
            fill={
              frame.ack?.accepted === false
                ? "var(--color-rose)"
                : frame.kind === "ack"
                  ? "var(--color-lavender)"
                  : "var(--color-sage)"
            }
            stroke="var(--color-ink)"
            opacity={active ? 1 : 0.6}
          />

          <text
            x={192 + index * 68}
            y="149"
            textAnchor="middle"
            fontSize="10"
            fill="var(--color-ink)"
          >
            #{frame.grpcEventsRead}
          </text>
        </g>
      ))}

      <text x="300" y="194" fontSize="12" textAnchor="middle" fill="#658c43">
        stream RobotEvent
      </text>

      <text
        x="300"
        y="213"
        fontSize="10"
        textAnchor="middle"
        fill="var(--color-muted)"
      >
        One native gRPC call
      </text>
    </svg>
  );
}
