import { useId } from "react";

type MessageToken = {
  key: string;
  label: string;
  tone?: "response" | "ack" | "error";
};

type RpcSceneProps = {
  requestLabel: string;
  responseLabel: string;
  active?: boolean;

  outgoing?: MessageToken;
  incoming?: MessageToken;

  error?: string;
};

function Platform() {
  return (
    <g>
      <path d="M0 124 L82 79 L164 124 L82 169 Z" fill="#e7ded0" />
      <path d="M0 124 V135 L82 180 V169 Z" fill="#c6baa8" />
      <path d="M82 169 L164 124 V135 L82 180 Z" fill="#b4ab9d" />
    </g>
  );
}

function ClientNode() {
  return (
    <g
      transform="translate(28 42)"
      stroke="var(--color-ink)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <Platform />

      <path d="M29 46 L111 4 V88 L29 130 Z" fill="#b4ab9d" />
      <path d="M36 49 L104 14 V84 L36 119 Z" fill="var(--color-surface)" />
      <path
        d="M44 55 L96 28 V50 L44 77 Z"
        fill="var(--color-sage)"
        stroke="none"
      />
      <path
        d="M29 130 L111 88 L143 106 L61 148 Z"
        fill="var(--color-surface)"
      />

      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${42 + i * 7} ${128 + i * 4} l64 -33`}
          stroke="#b4ab9d"
          strokeWidth="1"
        />
      ))}
    </g>
  );
}

function ServerNode() {
  return (
    <g
      transform="translate(568 42)"
      stroke="var(--color-ink)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <Platform />

      <path d="M40 28 L95 0 L133 21 L78 49 Z" fill="var(--color-surface)" />
      <path d="M40 28 L78 49 V145 L40 124 Z" fill="var(--color-lavender)" />
      <path d="M78 49 L133 21 V117 L78 145 Z" fill="#c9badf" />

      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path
            d={`M85 ${61 + i * 20}
                L126 ${40 + i * 20}
                v12 l-41 21 Z`}
            fill="var(--color-surface)"
            strokeWidth=".8"
          />

          <circle
            cx="90"
            cy={64 + i * 20}
            r="2.3"
            fill="var(--color-response)"
            stroke="none"
          />
        </g>
      ))}
    </g>
  );
}

function Packet({
  label,
  fill,
  direction,
}: {
  label: string;
  fill: string;
  direction: "out" | "in";
}) {
  return (
    <g className={direction === "out" ? "packet-out" : "packet-in"}>
      <rect
        x="-48"
        y="-17"
        width="96"
        height="34"
        rx="7"
        fill={fill}
        stroke="var(--color-ink)"
      />

      <text
        y="4"
        textAnchor="middle"
        fontSize="11"
        fontWeight="bold"
        fill="var(--color-ink)"
      >
        {label}
      </text>
    </g>
  );
}

export default function RpcScene({
  requestLabel,
  responseLabel,
  active = false,
  outgoing,
  incoming,
  error,
}: RpcSceneProps) {
  const id = useId();

  const gridId = `${id}-grid`;
  const requestId = `${id}-request`;
  const responseId = `${id}-response`;

  const responseFill =
    incoming?.tone === "ack"
      ? "var(--color-lavender)"
      : incoming?.tone === "error"
        ? "var(--color-rose)"
        : "var(--color-sage)";

  return (
    <figure
      className="overflow-hidden
                       rounded-panel border
                       border-line bg-paper"
    >
      <svg
        viewBox="0 0 760 285"
        className="block w-full font-mono"
        role="img"
        aria-label={`${requestLabel}; ${responseLabel}`}
      >
        <defs>
          <pattern
            id={gridId}
            width="40"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 11L20 0L40 11L20 22Z"
              fill="none"
              stroke="var(--color-line)"
              strokeWidth=".6"
            />
          </pattern>

          <marker
            id={requestId}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0 0L7 4L0 8Z" fill="var(--color-request)" />
          </marker>

          <marker
            id={responseId}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0 0L7 4L0 8Z" fill="var(--color-response)" />
          </marker>
        </defs>

        <rect width="760" height="285" fill={`url(#${gridId})`} opacity=".65" />

        <ClientNode />
        <ServerNode />

        {/* Request lane */}
        <path
          d="M205 96 H555"
          stroke="var(--color-request)"
          strokeWidth="2"
          strokeDasharray={active ? undefined : "5 5"}
          markerEnd={`url(#${requestId})`}
        />

        <text
          x="380"
          y="57"
          textAnchor="middle"
          fontSize="13"
          fontWeight="bold"
          fill="var(--color-request)"
        >
          {requestLabel}
        </text>

        {/* Response lane */}
        <path
          d="M555 169 H205"
          stroke="var(--color-response)"
          strokeWidth="2"
          strokeDasharray={active ? undefined : "5 5"}
          markerEnd={`url(#${responseId})`}
        />

        <text
          x="380"
          y="210"
          textAnchor="middle"
          fontSize="13"
          fontWeight="bold"
          fill="var(--color-response)"
        >
          {responseLabel}
        </text>

        {outgoing && (
          <g transform="translate(380 96)">
            <Packet
              key={outgoing.key}
              label={outgoing.label}
              fill="var(--color-apricot)"
              direction="out"
            />
          </g>
        )}

        {incoming && (
          <g transform="translate(380 169)">
            <Packet
              key={incoming.key}
              label={incoming.label}
              fill={responseFill}
              direction="in"
            />
          </g>
        )}

        <g textAnchor="middle" fill="var(--color-ink)">
          <text x="110" y="246" fontSize="15" fontWeight="bold">
            DemoHost
          </text>

          <text x="650" y="246" fontSize="15" fontWeight="bold">
            DemoService
          </text>

          <text x="380" y="133" fontSize="12" fill="var(--color-muted)">
            HTTP/2 · Protobuf
          </text>

          <text x="110" y="264" fontSize="10">
            .NET Client
          </text>

          <text x="650" y="264" fontSize="10">
            gRPC Server
          </text>
        </g>
      </svg>

      {error && (
        <div
          role="status"
          className="border-t border-line
                     bg-rose px-4 py-2
                     font-mono text-sm"
        >
          {error}
        </div>
      )}

      <figcaption
        className="border-t border-line
                             bg-surface px-4 py-3
                             text-xs text-muted"
      >
        Application-level visualization. Not a network packet capture.
      </figcaption>
    </figure>
  );
}
