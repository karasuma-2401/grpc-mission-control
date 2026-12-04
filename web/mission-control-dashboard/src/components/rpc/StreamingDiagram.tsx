type StreamingDiagramProps = {
  watching: boolean;
  messagesReceived: number;
};

export default function StreamingDiagram({
  watching,
  messagesReceived,
}: StreamingDiagramProps) {
  const visibleCount = Math.min(messagesReceived, 5);

  const messageNumbers = Array.from(
    { length: visibleCount },
    (_, index) => messagesReceived - index,
  );

  return (
    <svg
      viewBox="0 0 600 190"
      className="block w-full rounded-panel
                 border border-line bg-paper"
      role="img"
      aria-label="Server streaming: one request, multiple responses"
    >
      <defs>
        <pattern
          id="streaming-grid"
          width="32"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 10 L16 0 L32 10 L16 20 Z"
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="0.7"
          />
        </pattern>

        <marker
          id="stream-request"
          markerWidth="7"
          markerHeight="7"
          refX="6"
          refY="3.5"
          orient="auto"
        >
          <path d="M0 0 L7 3.5 L0 7 Z" fill="#a76127" />
        </marker>

        <marker
          id="stream-response"
          markerWidth="7"
          markerHeight="7"
          refX="6"
          refY="3.5"
          orient="auto"
        >
          <path d="M0 0 L7 3.5 L0 7 Z" fill="#658c43" />
        </marker>
      </defs>

      <rect width="600" height="190" fill="url(#streaming-grid)" />

      {/* Client and server */}
      <rect
        x="14"
        y="42"
        width="125"
        height="100"
        rx="10"
        fill="var(--color-surface)"
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />

      <rect
        x="461"
        y="42"
        width="125"
        height="100"
        rx="10"
        fill="var(--color-lavender)"
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />

      <g fill="var(--color-ink)" textAnchor="middle">
        <text x="76" y="85" fontSize="14" fontWeight="bold">
          DemoHost
        </text>

        <text x="76" y="105" fontSize="11">
          gRPC Client
        </text>

        <text x="523" y="85" fontSize="14" fontWeight="bold">
          DemoService
        </text>

        <text x="523" y="105" fontSize="11">
          gRPC Server
        </text>
      </g>

      {/* Single request */}
      <path
        d="M147 62 H453"
        stroke="#a76127"
        strokeWidth="2"
        strokeDasharray="6 4"
        markerEnd="url(#stream-request)"
      />

      <rect
        x="236"
        y="32"
        width="128"
        height="23"
        rx="5"
        fill="var(--color-apricot)"
        stroke="var(--color-ink)"
      />

      <text
        x="300"
        y="47"
        fontSize="11"
        textAnchor="middle"
        fill="var(--color-ink)"
      >
        RobotRequest × 1
      </text>

      {/* Stream response direction */}
      <path
        d="M453 119 H147"
        stroke="#658c43"
        strokeWidth="2"
        strokeDasharray={watching ? undefined : "6 4"}
        markerEnd="url(#stream-response)"
      />

      {messageNumbers.map((number, index) => (
        <g key={number}>
          <rect
            x={166 + index * 53}
            y="107"
            width="38"
            height="24"
            rx="5"
            fill="var(--color-sage)"
            stroke="#658c43"
          />

          <text
            x={185 + index * 53}
            y="123"
            textAnchor="middle"
            fontSize="10"
            fill="var(--color-sage-dark)"
          >
            #{number}
          </text>
        </g>
      ))}

      <text
        x="300"
        y="158"
        textAnchor="middle"
        fontSize="12"
        fill="var(--color-muted)"
      >
        stream RobotState
      </text>
    </svg>
  );
}
