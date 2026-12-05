import { useEffect, useReducer, useState, type KeyboardEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";

import { useI18n } from "../../i18n/useI18n";
import Button from "../ui/Button";
import Panel from "../ui/Panel";
import RpcScene from "../illustrations/RpcScene";
import { lessons, type LessonKind } from "./lessons";
import {
  createInitialPlaybackState,
  evaluateStepVisuals,
  playbackReducer,
  type PlaybackSpeed,
} from "./playback";

const speedOptions: readonly PlaybackSpeed[] = [0.5, 1, 2];

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listener = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  return reduced;
}

export default function LessonSteps({ kind }: { kind: LessonKind }) {
  const { t, pick } = useI18n();
  const reducedMotion = useReducedMotion();

  const steps = lessons[kind];
  const [state, dispatch] = useReducer(
    playbackReducer,
    undefined,
    createInitialPlaybackState,
  );

  const safeIndex = Math.min(state.stepIndex, steps.length - 1);
  const current = steps[safeIndex];

  // Drive playback smoothly with requestAnimationFrame ONLY when actively playing.
  useEffect(() => {
    if (state.status !== "playing" || reducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      dispatch({
        type: "TICK",
        deltaMs: delta,
        stepDurationMs: current.durationMs,
      });
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    const handleVisibility = () => {
      if (document.hidden) {
        dispatch({ type: "PAUSE" });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [state.status, reducedMotion, current.durationMs]);

  const visuals = evaluateStepVisuals(current, state, reducedMotion, pick);

  const isPlaying = state.status === "playing" && !reducedMotion;
  const isLastStep = safeIndex === steps.length - 1;

  function handleSelectStep(index: number) {
    dispatch({
      type: "SELECT_STEP",
      index,
      totalSteps: steps.length,
      autoPlay: !reducedMotion,
    });
  }

  function handlePrev() {
    if (safeIndex === 0) return;
    dispatch({
      type: "PREV_STEP",
      totalSteps: steps.length,
      autoPlay: !reducedMotion,
    });
  }

  function handleNext() {
    dispatch({
      type: "NEXT_STEP",
      totalSteps: steps.length,
      autoPlay: !reducedMotion,
    });
  }

  function handleTogglePlay() {
    if (reducedMotion) return;
    if (isPlaying) {
      dispatch({ type: "PAUSE" });
    } else {
      dispatch({ type: "PLAY", stepDurationMs: current.durationMs });
    }
  }

  function handleReplay() {
    if (reducedMotion) return;
    dispatch({ type: "REPLAY" });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    } else if (
      event.key === " " &&
      target?.tagName !== "BUTTON" &&
      !reducedMotion
    ) {
      event.preventDefault();
      handleTogglePlay();
    } else if (
      (event.key === "r" || event.key === "R") &&
      !event.ctrlKey &&
      !event.metaKey &&
      !reducedMotion
    ) {
      event.preventDefault();
      handleReplay();
    }
  }

  return (
    <Panel>
      <div onKeyDown={handleKeyDown} className="space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold">{t("guided.title")}</h3>
            <p className="mt-0.5 text-xs text-muted">{t("guided.notice")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!reducedMotion && (
              <div
                role="group"
                aria-label={t("guided.speedAria")}
                className="inline-flex items-center rounded-lg border border-line bg-paper p-0.5 font-mono text-[11px]"
              >
                {speedOptions.map((spd) => {
                  const active = state.speed === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      aria-pressed={active}
                      onClick={() => dispatch({ type: "SET_SPEED", speed: spd })}
                      className={`rounded-md px-2 py-1 font-bold transition-colors ${
                        active
                          ? "bg-sage text-on-sage"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {spd}×
                    </button>
                  );
                })}
              </div>
            )}

            <span className="rounded-md border border-line bg-paper px-2.5 py-1 font-mono text-xs font-semibold text-ink">
              {t("guided.stepCounter", {
                current: safeIndex + 1,
                total: steps.length,
              })}
            </span>
          </div>
        </div>

        {/* Main interactive learning workspace: Canvas + Timeline on left, Narration + Code on right */}
        <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-4">
            {/* Isometric storytelling canvas */}
            <RpcScene
              mode="guided"
              requestLabel={
                current.requestLaneLabel
                  ? pick(current.requestLaneLabel)
                  : t("guided.requestLane")
              }
              responseLabel={
                current.responseLaneLabel
                  ? pick(current.responseLaneLabel)
                  : t("guided.responseLane")
              }
              active={visuals.active}
              clientFocus={visuals.clientFocus}
              serverFocus={visuals.serverFocus}
              serverProcessing={visuals.serverProcessing}
              requestClosed={visuals.requestClosed}
              limitBarrier={visuals.limitBarrier}
              outgoingPackets={visuals.outgoingPackets}
              incomingPackets={visuals.incomingPackets}
              error={visuals.errorText}
            />

            {/* Step progress scrubber bar */}
            {!reducedMotion && (
              <div
                className="h-1.5 overflow-hidden rounded-full bg-line/70"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-response transition-[width] duration-75"
                  style={{
                    width: `${
                      state.status === "completed"
                        ? 100
                        : state.status === "idle"
                          ? 0
                          : Math.round(visuals.progressRatio * 100)
                    }%`,
                  }}
                />
              </div>
            )}

            {/* Numbered interactive step timeline (Designed to Scale style) */}
            <nav
              aria-label={t("guided.timelineAria")}
              className="rounded-lg border border-line bg-paper p-3"
            >
              <ol className="grid gap-2 sm:grid-cols-2 md:grid-cols-4 lg:flex lg:flex-wrap lg:items-stretch">
                {steps.map((item, index) => {
                  const isCurrent = index === safeIndex;
                  const isPassed = index < safeIndex;
                  return (
                    <li key={item.id} className="lg:min-w-0 lg:flex-1">
                      <button
                        type="button"
                        aria-current={isCurrent ? "step" : undefined}
                        aria-label={t("guided.stepAria", {
                          index: index + 1,
                          title: pick(item.title),
                        })}
                        onClick={() => handleSelectStep(index)}
                        className={`flex h-full w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors duration-150 ${
                          isCurrent
                            ? "border-ink bg-sage text-on-sage shadow-hard"
                            : isPassed
                              ? "border-line bg-sage-soft/70 text-ink hover:border-control-border"
                              : "border-line bg-surface text-muted hover:border-control-border hover:text-ink"
                        }`}
                      >
                        <span
                          className={`grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[11px] font-bold ${
                            isCurrent
                              ? "border-on-sage bg-surface text-ink"
                              : isPassed
                                ? "border-response bg-sage text-on-sage"
                                : "border-line bg-paper text-muted"
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className="line-clamp-2 text-xs font-semibold leading-tight">
                          {pick(item.shortLabel)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* Playback controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {!reducedMotion && (
                  <>
                    <Button
                      variant="secondary"
                      onClick={handleReplay}
                      className="px-3 py-2 text-xs"
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      {t("guided.replay")}
                    </Button>

                    <Button
                      variant="secondary"
                      aria-pressed={isPlaying}
                      onClick={handleTogglePlay}
                      className="px-3 py-2 text-xs"
                    >
                      {isPlaying ? (
                        <Pause size={14} aria-hidden="true" />
                      ) : (
                        <Play size={14} aria-hidden="true" />
                      )}
                      {isPlaying ? t("guided.pause") : t("guided.play")}
                    </Button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={safeIndex === 0}
                  onClick={handlePrev}
                  className="px-3 py-2 text-xs"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  {t("guided.prev")}
                </Button>

                <Button onClick={handleNext} className="px-3.5 py-2 text-xs">
                  {isLastStep ? t("guided.restart") : t("guided.next")}
                  <ChevronRight size={15} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>

          {/* Step explanation + code + takeaway panel */}
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-paper p-4 sm:p-5">
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-bold tracking-wider text-muted uppercase">
                {t("guided.stepCounter", {
                  current: safeIndex + 1,
                  total: steps.length,
                })}
              </p>

              <h4 className="font-display text-2xl leading-snug text-ink sm:text-3xl">
                {pick(current.title)}
              </h4>

              <p className="text-sm leading-6 text-muted">
                {pick(current.description)}
              </p>

              <div>
                <p className="mb-1.5 font-mono text-[10px] font-bold tracking-wider text-muted">
                  {t("guided.codeLabel")}
                </p>
                <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-3 font-mono text-xs leading-5 text-ink">
                  <code>{current.code}</code>
                </pre>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-lavender p-3.5 text-on-lavender">
              <p className="font-mono text-[11px] font-bold tracking-wider">
                {t("common.keyTakeaway")}
              </p>
              <p className="mt-1.5 text-xs leading-5">
                {pick(current.takeaway)}
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted">
          {reducedMotion
            ? t("guided.reducedMotionNotice")
            : t("guided.shortcuts")}
        </p>
      </div>
    </Panel>
  );
}
