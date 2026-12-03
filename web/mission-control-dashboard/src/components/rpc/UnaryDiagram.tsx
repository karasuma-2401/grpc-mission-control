type UnaryDiagramProps = {
  pending: boolean;
};

export default function UnaryDiagram({ pending }: UnaryDiagramProps) {
  return (
    <svg
      viewBox="0 0 760 340"
      className="block w-full rounded-panel
                 border border-line bg-paper"
      role="img"
      aria-label="Sơ đồ minh họa Unary RPC giữa DemoHost và DemoService"
    >
      <defs>
        {/* Isometric grid */}
        <pattern
          id="iso-grid"
          width="48"
          height="28"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 14 L24 0 L48 14 L24 28 Z"
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="0.8"
          />
        </pattern>

        {/* Request arrow */}
        <marker
          id="request-arrow"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0 0 L8 4 L0 8 Z" fill="#a76127" />
        </marker>

        {/* Response arrow */}
        <marker
          id="response-arrow"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0 0 L8 4 L0 8 Z" fill="#658c43" />
        </marker>
      </defs>

      {/* Background */}
      <rect width="760" height="340" fill="url(#iso-grid)" opacity="0.65" />

      {/* Client illustration */}
      <g
        transform="translate(64 76)"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        {/* Platform */}
        <path d="M0 126 L90 77 L180 126 L90 175 Z" fill="#e7ded0" />

        <path d="M0 126 V138 L90 187 V175 Z" fill="#d6cabb" />

        <path d="M90 175 L180 126 V138 L90 187 Z" fill="#c5b8a7" />

        {/* Laptop screen */}
        <path d="M35 37 L119 0 V91 L35 128 Z" fill="#b4ab9d" />

        <path d="M42 41 L112 10 V87 L42 118 Z" fill="var(--color-surface)" />

        <path
          d="M50 49 L104 25 V47 L50 71 Z"
          fill="var(--color-sage)"
          stroke="none"
        />

        {/* Laptop keyboard */}
        <path
          d="M35 128 L119 91 L153 109 L70 151 Z"
          fill="var(--color-surface)"
        />

        {[0, 1, 2, 3].map((index) => (
          <path
            key={index}
            d={`M${48 + index * 5} ${128 + index * 3}
                l65 -29`}
            stroke="#b4ab9d"
            strokeWidth="1.5"
          />
        ))}
      </g>

      {/* Server illustration */}
      <g
        transform="translate(520 76)"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        {/* Platform */}
        <path d="M0 126 L90 77 L180 126 L90 175 Z" fill="#e7ded0" />

        <path d="M0 126 V138 L90 187 V175 Z" fill="#d6cabb" />

        <path d="M90 175 L180 126 V138 L90 187 Z" fill="#c5b8a7" />

        {/* Server top */}
        <path d="M48 32 L104 4 L145 25 L89 53 Z" fill="var(--color-surface)" />

        {/* Server left */}
        <path d="M48 32 L89 53 V144 L48 123 Z" fill="var(--color-lavender)" />

        {/* Server front */}
        <path d="M89 53 L145 25 V116 L89 144 Z" fill="#c9badf" />

        {/* Server trays */}
        {[0, 1, 2].map((index) => (
          <g key={index}>
            <path
              d={`M97 ${66 + index * 23}
                  L136 ${46 + index * 23}
                  v12 l-39 20 Z`}
              fill="var(--color-surface)"
              strokeWidth="1"
            />

            <circle
              cx="103"
              cy={70 + index * 23}
              r="2.5"
              fill="#658c43"
              stroke="none"
            />
          </g>
        ))}
      </g>

      {/* Expected request and response directions */}
      <g className={pending ? "motion-safe:animate-pulse" : ""}>
        {/* Request */}
        <path
          d="M255 122 H510"
          stroke="#a76127"
          strokeWidth="2.5"
          strokeDasharray="7 5"
          markerEnd="url(#request-arrow)"
        />

        <rect
          x="326"
          y="88"
          width="108"
          height="24"
          rx="6"
          fill="var(--color-apricot)"
          stroke="var(--color-ink)"
        />

        <text
          x="380"
          y="104"
          textAnchor="middle"
          fontSize="12"
          fill="var(--color-ink)"
        >
          Request
        </text>

        {/* Response */}
        <path
          d="M510 190 H255"
          stroke="#658c43"
          strokeWidth="2.5"
          strokeDasharray="7 5"
          markerEnd="url(#response-arrow)"
        />

        <rect
          x="326"
          y="203"
          width="108"
          height="24"
          rx="6"
          fill="var(--color-sage)"
          stroke="var(--color-ink)"
        />

        <text
          x="380"
          y="219"
          textAnchor="middle"
          fontSize="12"
          fill="var(--color-ink)"
        >
          Response
        </text>
      </g>

      {/* Labels */}
      <g textAnchor="middle" fill="var(--color-ink)">
        <text x="154" y="286" fontSize="16" fontWeight="bold">
          DemoHost
        </text>

        <text x="154" y="306" fontSize="11">
          .NET gRPC Client
        </text>

        <text x="610" y="286" fontSize="16" fontWeight="bold">
          DemoService
        </text>

        <text x="610" y="306" fontSize="11">
          ASP.NET Core gRPC
        </text>

        <text x="380" y="165" fontSize="13" fill="var(--color-muted)">
          HTTP/2 · Protobuf
        </text>
      </g>
    </svg>
  );
}
