import type { LocalizedText } from "../../i18n/types";
import type { ScenePacket } from "../illustrations/RpcScene";
import type { LessonStep } from "./lessons";

export type PlaybackStatus = "idle" | "playing" | "paused" | "completed";
export type PlaybackSpeed = 0.5 | 1 | 2;

export type PlaybackState = {
  stepIndex: number;
  status: PlaybackStatus;
  elapsedMs: number;
  speed: PlaybackSpeed;
};

export type PlaybackAction =
  | { type: "SELECT_STEP"; index: number; totalSteps: number; autoPlay?: boolean }
  | { type: "NEXT_STEP"; totalSteps: number; autoPlay?: boolean }
  | { type: "PREV_STEP"; totalSteps: number; autoPlay?: boolean }
  | { type: "PLAY"; stepDurationMs: number }
  | { type: "PAUSE" }
  | { type: "REPLAY" }
  | { type: "SET_SPEED"; speed: PlaybackSpeed }
  | { type: "TICK"; deltaMs: number; stepDurationMs: number };

export function createInitialPlaybackState(): PlaybackState {
  return {
    stepIndex: 0,
    status: "idle",
    elapsedMs: 0,
    speed: 1,
  };
}

export function playbackReducer(
  state: PlaybackState,
  action: PlaybackAction,
): PlaybackState {
  switch (action.type) {
    case "SELECT_STEP": {
      const clamped = Math.max(0, Math.min(action.totalSteps - 1, action.index));
      return {
        ...state,
        stepIndex: clamped,
        status: action.autoPlay ? "playing" : "idle",
        elapsedMs: 0,
      };
    }

    case "NEXT_STEP": {
      const next = (state.stepIndex + 1) % action.totalSteps;
      return {
        ...state,
        stepIndex: next,
        status: action.autoPlay ? "playing" : "idle",
        elapsedMs: 0,
      };
    }

    case "PREV_STEP": {
      const prev = Math.max(0, state.stepIndex - 1);
      return {
        ...state,
        stepIndex: prev,
        status: action.autoPlay ? "playing" : "idle",
        elapsedMs: 0,
      };
    }

    case "PLAY": {
      const restart =
        state.status === "completed" || state.elapsedMs >= action.stepDurationMs;
      return {
        ...state,
        status: "playing",
        elapsedMs: restart ? 0 : state.elapsedMs,
      };
    }

    case "PAUSE": {
      if (state.status !== "playing") return state;
      return {
        ...state,
        status: "paused",
      };
    }

    case "REPLAY": {
      return {
        ...state,
        status: "playing",
        elapsedMs: 0,
      };
    }

    case "SET_SPEED": {
      return {
        ...state,
        speed: action.speed,
      };
    }

    case "TICK": {
      if (state.status !== "playing") return state;
      const safeDelta = Math.max(0, Math.min(100, action.deltaMs));
      const nextElapsed = state.elapsedMs + safeDelta * state.speed;
      if (nextElapsed >= action.stepDurationMs) {
        return {
          ...state,
          status: "completed",
          elapsedMs: action.stepDurationMs,
        };
      }
      return {
        ...state,
        elapsedMs: nextElapsed,
      };
    }
  }
}

export type EvaluatedStepVisuals = {
  outgoingPackets: ScenePacket[];
  incomingPackets: ScenePacket[];
  clientFocus: boolean;
  serverFocus: boolean;
  serverProcessing: boolean;
  requestClosed: boolean;
  limitBarrier: boolean;
  errorText?: string;
  active: boolean;
  progressRatio: number;
};

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

export function evaluateStepVisuals(
  step: LessonStep,
  state: PlaybackState,
  reducedMotion: boolean,
  pick: (text: LocalizedText) => string,
): EvaluatedStepVisuals {
  // Show crisp deterministic end-of-step scene when idle (initial glance), completed, or reduced motion.
  const effectiveElapsed =
    reducedMotion || state.status === "idle" || state.status === "completed"
      ? step.durationMs
      : state.elapsedMs;

  const outgoingPackets: ScenePacket[] = [];
  const incomingPackets: ScenePacket[] = [];
  let clientFocus = false;
  let serverFocus = false;
  let serverProcessing = false;
  let requestClosed = false;
  let limitBarrier = false;
  let errorText: string | undefined;

  for (const cue of step.cues) {
    if (effectiveElapsed < cue.atMs) continue;

    switch (cue.kind) {
      case "node-focus": {
        const within =
          effectiveElapsed <= cue.atMs + cue.durationMs ||
          effectiveElapsed >= step.durationMs;
        if (within) {
          if (cue.target === "client" || cue.target === "both") {
            clientFocus = true;
          }
          if (cue.target === "server" || cue.target === "both") {
            serverFocus = true;
          }
        }
        break;
      }

      case "processing": {
        if (effectiveElapsed <= cue.atMs + cue.durationMs) {
          serverProcessing = true;
          serverFocus = true;
        }
        break;
      }

      case "half-close": {
        requestClosed = true;
        break;
      }

      case "limit-barrier": {
        limitBarrier = true;
        break;
      }

      case "reject": {
        errorText = pick(cue.label);
        break;
      }

      case "message": {
        const localElapsed = effectiveElapsed - cue.atMs;
        const finished = localElapsed >= cue.durationMs;
        if (finished && !cue.persist) break;

        const linear = finished ? 1 : localElapsed / Math.max(1, cue.durationMs);
        const eased = easeOutCubic(linear);
        const endProgress = cue.endProgress ?? 0.94;
        const progress = eased * endProgress;

        const packet: ScenePacket = {
          id: cue.id,
          label: pick(cue.label),
          tone: cue.tone,
          progress,
          offsetY: cue.offsetY,
        };

        if (cue.lane === "request") {
          outgoingPackets.push(packet);
        } else {
          incomingPackets.push(packet);
        }
        break;
      }
    }
  }

  return {
    outgoingPackets,
    incomingPackets,
    clientFocus,
    serverFocus,
    serverProcessing,
    requestClosed,
    limitBarrier,
    errorText,
    active: state.status === "playing" && !reducedMotion,
    progressRatio:
      state.status === "idle"
        ? 0
        : Math.max(0, Math.min(1, state.elapsedMs / Math.max(1, step.durationMs))),
  };
}
