import { useId } from "react";
import { Pause, Play } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";

export type PacketTone = "request" | "response" | "ack" | "error";

export type ScenePacket = {
  id: string;
  label: string;
  tone: PacketTone;
  /** Deterministic 0..1 travel progress for Guided playback. Omit for live CSS animation. */
  progress?: number;
  offsetY?: number;
  rejected?: boolean;
};

export type RpcSceneProps = {
  requestLabel: string;
  responseLabel: string;
  mode?: "live" | "guided" | "overview";
  active?: boolean;
  clientFocus?: boolean;
  serverFocus?: boolean;
  serverProcessing?: boolean;
  requestClosed?: boolean;
  limitBarrier?: boolean;
  outgoingPackets?: readonly ScenePacket[];
  incomingPackets?: readonly ScenePacket[];
  error?: string;
  caption?: string;
  showLegend?: boolean;
  coalescedNote?: boolean;
  visualsPaused?: boolean;
  onToggleVisualsPaused?: () => void;
};

const LANE_START_X = 212;
const LANE_END_X = 548;
const REQUEST_LANE_Y = 96;
const RESPONSE_LANE_Y = 172;

function getPacketColors(tone: PacketTone): {
  fill: string;
  text: string;
  border: string;
} {
  switch (tone) {
    case "request":
      return {
        fill: "var(--mc-apricot)",
        text: "var(--mc-on-apricot)",
        border: "var(--mc-request)",
      };
    case "ack":
      return {
        fill: "var(--mc-lavender)",
        text: "var(--mc-on-lavender)",
        border: "var(--mc-ack)",
      };
    case "error":
      return {
        fill: "var(--mc-rose)",
        text: "var(--mc-on-rose)",
        border: "var(--mc-danger-border)",
      };
    case "response":
    default:
      return {
        fill: "var(--mc-sage)",
        text: "var(--mc-on-sage)",
        border: "var(--mc-response)",
      };
  }
}

function Platform({ focused }: { focused: boolean }) {
  return (
    <g>
      {/* Ground contact shadow */}
      <path
        d="M-6 136 L82 88 L170 136 L82 186 Z"
        fill="var(--mc-scene-shadow)"
        opacity="var(--mc-scene-shadow-opacity)"
        stroke="none"
      />
      {/* Focus halo */}
      {focused && (
        <path
          d="M-5 124 L82 75 L169 124 L82 173 Z"
          fill="none"
          stroke="var(--mc-focus)"
          strokeWidth="2.4"
          strokeDasharray="6 4"
          className="node-halo-pulse"
        />
      )}
      <path
        d="M0 124 L82 79 L164 124 L82 169 Z"
        fill="var(--mc-scene-top)"
      />
      <path
        d="M0 124 V135 L82 180 V169 Z"
        fill="var(--mc-scene-side)"
      />
      <path
        d="M82 169 L164 124 V135 L82 180 Z"
        fill="var(--mc-scene-front)"
      />
    </g>
  );
}

function ClientNode({ focused, active }: { focused: boolean; active: boolean }) {
  return (
    <g
      transform="translate(26 42)"
      stroke="var(--mc-ink)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <Platform focused={focused} />

      {/* Laptop screen lid */}
      <path
        d="M29 46 L111 4 V88 L29 130 Z"
        fill="var(--mc-scene-front)"
      />
      <path
        d="M36 49 L104 14 V84 L36 119 Z"
        fill="var(--mc-surface)"
      />
      {/* Active UI block on screen */}
      <path
        d="M44 55 L96 28 V52 L44 79 Z"
        fill={focused || active ? "var(--mc-sage)" : "var(--mc-apricot-soft)"}
        stroke="none"
      />
      <path
        d="M44 86 L80 67"
        stroke="var(--mc-muted)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M44 96 L92 71"
        stroke="var(--mc-line)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Keyboard base */}
      <path
        d="M29 130 L111 88 L143 106 L61 148 Z"
        fill="var(--mc-surface-raised)"
      />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${42 + i * 7} ${128 + i * 4} l64 -33`}
          stroke="var(--mc-scene-front)"
          strokeWidth="1"
        />
      ))}
    </g>
  );
}

function ServerNode({
  focused,
  processing,
  active,
  processingLabel,
}: {
  focused: boolean;
  processing: boolean;
  active: boolean;
  processingLabel: string;
}) {
  return (
    <g
      transform="translate(570 42)"
      stroke="var(--mc-ink)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <Platform focused={focused || processing} />

      {/* Rack body */}
      <path
        d="M40 28 L95 0 L133 21 L78 49 Z"
        fill="var(--mc-surface-raised)"
      />
      <path
        d="M40 28 L78 49 V145 L40 124 Z"
        fill="var(--mc-lavender)"
      />
      <path
        d="M78 49 L133 21 V117 L78 145 Z"
        fill="var(--mc-scene-server-side)"
      />

      {/* Server blades + LEDs */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path
            d={`M85 ${61 + i * 20} L126 ${40 + i * 20} v12 l-41 21 Z`}
            fill="var(--mc-surface)"
            strokeWidth="0.9"
          />
          <circle
            cx="91"
            cy={64 + i * 20}
            r="2.5"
            fill={
              processing
                ? i % 2 === 0
                  ? "var(--mc-request)"
                  : "var(--mc-response)"
                : active
                  ? "var(--mc-response)"
                  : "var(--mc-muted)"
            }
            stroke="none"
            className={processing ? "node-halo-pulse" : undefined}
          />
        </g>
      ))}

      {processing && (
        <g transform="translate(82 -8)" stroke="none">
          <rect
            x="-46"
            y="-12"
            width="92"
            height="22"
            rx="11"
            fill="var(--mc-lavender)"
            stroke="var(--mc-ack)"
            strokeWidth="1.2"
          />
          <text
            y="3"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="bold"
            fill="var(--mc-on-lavender)"
          >
            {processingLabel}
          </text>
        </g>
      )}
    </g>
  );
}

function PacketChip({
  packet,
  direction,
}: {
  packet: ScenePacket;
  direction: "out" | "in";
}) {
  const colors = getPacketColors(packet.tone);
  const label =
    packet.label.length > 15 ? `${packet.label.slice(0, 14)}…` : packet.label;
  const width = Math.max(82, Math.min(126, label.length * 7.2 + 24));
  const halfW = width / 2;

  const content = (
    <g>
      {/* Crisp isometric hard offset shadow */}
      <rect
        x={-halfW + 2}
        y={-14}
        width={width}
        height={32}
        rx="7"
        fill="var(--mc-scene-shadow)"
        opacity="0.22"
      />
      <rect
        x={-halfW}
        y={-16}
        width={width}
        height={32}
        rx="7"
        fill={colors.fill}
        stroke={colors.border}
        strokeWidth="1.5"
      />
      <text
        y="4"
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="bold"
        fill={colors.text}
      >
        {label}
      </text>
    </g>
  );

  // Deterministic guided progress positioning
  if (packet.progress !== undefined) {
    const clamped = Math.max(0, Math.min(1, packet.progress));
    const x =
      direction === "out"
        ? LANE_START_X + clamped * (LANE_END_X - LANE_START_X)
        : LANE_END_X - clamped * (LANE_END_X - LANE_START_X);
    const y =
      (direction === "out" ? REQUEST_LANE_Y : RESPONSE_LANE_Y) +
      (packet.offsetY ?? 0);
    const edgeOpacity =
      clamped < 0.06 ? clamped / 0.06 : clamped > 0.96 ? 0.92 : 1;

    return (
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} opacity={edgeOpacity}>
        {content}
      </g>
    );
  }

  // Live event flight animation along full lane
  const centerX = (LANE_START_X + LANE_END_X) / 2;
  const laneY =
    (direction === "out" ? REQUEST_LANE_Y : RESPONSE_LANE_Y) +
    (packet.offsetY ?? 0);

  return (
    <g transform={`translate(${centerX} ${laneY})`}>
      <g className={direction === "out" ? "live-packet-out" : "live-packet-in"}>
        {content}
      </g>
    </g>
  );
}

export default function RpcScene({
  requestLabel,
  responseLabel,
  mode = "live",
  active = false,
  clientFocus = false,
  serverFocus = false,
  serverProcessing = false,
  requestClosed = false,
  limitBarrier = false,
  outgoingPackets = [],
  incomingPackets = [],
  error,
  caption,
  showLegend = true,
  coalescedNote = false,
  visualsPaused = false,
  onToggleVisualsPaused,
}: RpcSceneProps) {
  const { t } = useI18n();
  const id = useId();

  const gridId = `${id}-grid`;
  const requestArrowId = `${id}-req-arrow`;
  const responseArrowId = `${id}-res-arrow`;

  const resolvedCaption =
    caption ??
    (mode === "guided"
      ? t("scene.captionGuided")
      : coalescedNote
        ? t("scene.captionLiveCoalesced")
        : t("scene.captionLive"));

  return (
    <figure className="overflow-hidden rounded-panel border border-line bg-paper">
      {/* Top scene meta strip for mode clarity and optional live pause-visuals */}
      {(mode === "guided" || onToggleVisualsPaused) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3.5 py-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
              mode === "guided"
                ? "border-ack/50 bg-lavender text-on-lavender"
                : "border-response/50 bg-sage text-on-sage"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                mode === "guided" ? "bg-ack" : "bg-response"
              }`}
              aria-hidden="true"
            />
            {mode === "guided" ? t("scene.badgeGuided") : t("scene.badgeLive")}
          </span>

          {onToggleVisualsPaused && (
            <button
              type="button"
              aria-pressed={visualsPaused}
              onClick={onToggleVisualsPaused}
              className="inline-flex items-center gap-1.5 rounded-md border border-control-border bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold text-ink transition-colors hover:border-ink hover:bg-lavender hover:text-on-lavender"
            >
              {visualsPaused ? (
                <Play size={12} aria-hidden="true" />
              ) : (
                <Pause size={12} aria-hidden="true" />
              )}
              {visualsPaused
                ? t("scene.resumeVisuals")
                : t("scene.pauseVisuals")}
            </button>
          )}
        </div>
      )}

      <svg
        viewBox="0 0 760 292"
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
              stroke="var(--mc-scene-grid)"
              strokeWidth="0.7"
            />
          </pattern>

          <marker
            id={requestArrowId}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0 0L7 4L0 8Z" fill="var(--mc-request)" />
          </marker>

          <marker
            id={responseArrowId}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0 0L7 4L0 8Z" fill="var(--mc-response)" />
          </marker>
        </defs>

        <rect width="760" height="292" fill={`url(#${gridId})`} opacity="0.75" />

        <ClientNode focused={clientFocus} active={active} />
        <ServerNode
          focused={serverFocus}
          processing={serverProcessing}
          active={active}
          processingLabel={t("scene.processing")}
        />

        {/* Request lane */}
        <path
          d={`M${LANE_START_X} ${REQUEST_LANE_Y} H${LANE_END_X}`}
          stroke="var(--mc-request)"
          strokeWidth="2.2"
          strokeDasharray={requestClosed ? "3 5" : active ? "8 4" : "5 5"}
          opacity={requestClosed ? 0.5 : 1}
          className={
            active && !requestClosed && !visualsPaused
              ? "lane-flow-out"
              : undefined
          }
          markerEnd={requestClosed ? undefined : `url(#${requestArrowId})`}
        />

        <text
          x="380"
          y="58"
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="bold"
          fill="var(--mc-request-text)"
        >
          {requestLabel}
        </text>

        {/* Half-close EOF gate on request lane */}
        {requestClosed && (
          <g transform={`translate(${LANE_END_X - 6} ${REQUEST_LANE_Y})`}>
            <line
              x1="0"
              y1="-14"
              x2="0"
              y2="14"
              stroke="var(--mc-request)"
              strokeWidth="2.5"
            />
            <rect
              x="-66"
              y={limitBarrier ? "18" : "-34"}
              width="132"
              height="18"
              rx="4"
              fill="var(--mc-apricot-soft)"
              stroke="var(--mc-request)"
              strokeWidth="1"
            />
            <text
              x="0"
              y={limitBarrier ? "30" : "-22"}
              textAnchor="middle"
              fontSize="9"
              fontWeight="bold"
              fill="var(--mc-on-apricot)"
            >
              {t("scene.halfClosed")}
            </text>
          </g>
        )}

        {/* 4 MiB server per-message receive limit barrier */}
        {limitBarrier && (
          <g transform="translate(526 96)">
            <line
              x1="0"
              y1="-26"
              x2="0"
              y2="28"
              stroke="var(--mc-danger-border)"
              strokeWidth="2.5"
              strokeDasharray="4 3"
            />
            <rect
              x="-46"
              y="-46"
              width="92"
              height="18"
              rx="4"
              fill="var(--mc-rose)"
              stroke="var(--mc-danger-border)"
              strokeWidth="1"
            />
            <text
              x="0"
              y="-34"
              textAnchor="middle"
              fontSize="9"
              fontWeight="bold"
              fill="var(--mc-on-rose)"
            >
              {t("scene.limitBarrier")}
            </text>
          </g>
        )}

        {/* Response lane */}
        <path
          d={`M${LANE_END_X} ${RESPONSE_LANE_Y} H${LANE_START_X}`}
          stroke="var(--mc-response)"
          strokeWidth="2.2"
          strokeDasharray={active ? "8 4" : "5 5"}
          className={active && !visualsPaused ? "lane-flow-in" : undefined}
          markerEnd={`url(#${responseArrowId})`}
        />

        <text
          x="380"
          y="214"
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="bold"
          fill="var(--mc-response-text)"
        >
          {responseLabel}
        </text>

        {/* Center protocol pill */}
        <g transform="translate(380 134)">
          <rect
            x="-74"
            y="-12"
            width="148"
            height="24"
            rx="12"
            fill="var(--mc-surface)"
            stroke="var(--mc-line)"
            strokeWidth="1"
          />
          <text
            y="4"
            textAnchor="middle"
            fontSize="11"
            fill="var(--mc-muted)"
          >
            {t("scene.protocolBadge")}
          </text>
        </g>

        {/* Outgoing packets */}
        {outgoingPackets.map((packet) => (
          <PacketChip key={packet.id} packet={packet} direction="out" />
        ))}

        {/* Incoming packets */}
        {incomingPackets.map((packet) => (
          <PacketChip key={packet.id} packet={packet} direction="in" />
        ))}

        {/* Node labels */}
        <g textAnchor="middle" fill="var(--mc-ink)">
          <text x="108" y="250" fontSize="14.5" fontWeight="bold">
            {t("scene.clientTitle")}
          </text>
          <text x="652" y="250" fontSize="14.5" fontWeight="bold">
            {t("scene.serverTitle")}
          </text>
          <text x="108" y="268" fontSize="10.5" fill="var(--mc-muted)">
            {t("scene.clientSub")}
          </text>
          <text x="652" y="268" fontSize="10.5" fill="var(--mc-muted)">
            {t("scene.serverSub")}
          </text>
        </g>
      </svg>

      {error && (
        <div
          role="status"
          className="border-t border-danger-border bg-rose px-4 py-2 font-mono text-xs font-semibold text-on-rose"
        >
          {error}
        </div>
      )}

      {visualsPaused && (
        <div className="border-t border-line bg-apricot-soft px-4 py-2 text-xs text-on-apricot">
          {t("scene.visualsPausedHint")}
        </div>
      )}

      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-2.5 text-xs text-muted">
        {showLegend && (
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-request bg-apricot"
                aria-hidden="true"
              />
              {t("scene.legendRequest")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-response bg-sage"
                aria-hidden="true"
              />
              {t("scene.legendResponse")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-ack bg-lavender"
                aria-hidden="true"
              />
              {t("scene.legendAck")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-danger-border bg-rose"
                aria-hidden="true"
              />
              {t("scene.legendError")}
            </span>
          </div>
        )}

        <span>{resolvedCaption}</span>
      </figcaption>
    </figure>
  );
}
