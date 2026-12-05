import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { messages } from "../src/i18n/messages.ts";
import {
  formatBytesLocale,
  formatControlAction,
  formatCoordinates,
  formatDateTime,
  formatMs,
  formatNumber,
  formatRobotStatus,
  formatTransferStage,
  interpolate,
  pickLocalized,
} from "../src/i18n/formatters.ts";
import {
  DEFAULT_LANGUAGE,
  parseStoredLanguage,
  readStoredLanguage,
  writeStoredLanguage,
} from "../src/i18n/storage.ts";
import {
  DEFAULT_THEME,
  parseStoredTheme,
  readStoredTheme,
  writeStoredTheme,
} from "../src/theme/storage.ts";
import { lessons } from "../src/components/learning/lessons.ts";
import {
  createInitialPlaybackState,
  evaluateStepVisuals,
  playbackReducer,
} from "../src/components/learning/playback.ts";
import { createLiveLaneStore } from "../src/components/rpc/useLivePacketQueue.ts";
import { transferScenarios } from "../src/api/transfer.ts";

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{(\w+)\}/g) ?? [];
  return [...new Set(matches)].sort();
}

describe("P6.5 i18n dictionary & content parity", () => {
  it("contains non-empty VI and EN strings with matching placeholders for every key", () => {
    const entries = Object.entries(messages);
    assert.ok(entries.length > 100, "Expected comprehensive dictionary entries");

    for (const [key, pair] of entries) {
      assert.equal(pair.length, 2, `${key} must be a [vi, en] tuple`);
      const [vi, en] = pair;
      assert.ok(vi.trim().length > 0, `${key} VI must not be empty`);
      assert.ok(en.trim().length > 0, `${key} EN must not be empty`);
      assert.deepEqual(
        extractPlaceholders(vi),
        extractPlaceholders(en),
        `Placeholder mismatch for key "${key}"`,
      );
    }
  });

  it("validates bilingual content in all Guided Learning lessons and Transfer scenarios", () => {
    for (const [kind, steps] of Object.entries(lessons)) {
      assert.ok(steps.length >= 4, `Lesson ${kind} must have >= 4 steps`);
      const ids = new Set<string>();
      for (const step of steps) {
        assert.ok(!ids.has(step.id), `Duplicate step id ${step.id}`);
        ids.add(step.id);
        assert.ok(step.shortLabel[0].trim() && step.shortLabel[1].trim());
        assert.ok(step.title[0].trim() && step.title[1].trim());
        assert.ok(step.description[0].trim() && step.description[1].trim());
        assert.ok(step.takeaway[0].trim() && step.takeaway[1].trim());
        assert.ok(step.code.trim().length > 0);
        assert.ok(step.durationMs > 0);
        for (const cue of step.cues) {
          if (cue.kind === "message" || cue.kind === "reject") {
            assert.ok(cue.label[0].trim() && cue.label[1].trim());
          }
        }
      }
    }

    assert.equal(transferScenarios.length, 4);
    for (const scenario of transferScenarios) {
      assert.ok(scenario.title[0].trim() && scenario.title[1].trim());
      assert.ok(scenario.description[0].trim() && scenario.description[1].trim());
    }
  });
});

describe("P6.5 locale-aware formatters", () => {
  it("formats numbers, ms, bytes, coordinates, and UTC timestamps accurately", () => {
    assert.equal(formatNumber(10000, "vi"), "10.000");
    assert.equal(formatNumber(10000, "en"), "10,000");

    assert.equal(formatMs(4.453, "vi"), "4,453 ms");
    assert.equal(formatMs(4.453, "en"), "4.453 ms");

    assert.equal(formatBytesLocale(1024 * 1024, "vi"), "1,00 MiB");
    assert.equal(formatBytesLocale(1024 * 1024, "en"), "1.00 MiB");
    assert.equal(formatBytesLocale(512, "vi"), "512 B");

    assert.equal(formatCoordinates(20, 30.5, "vi"), "20,0; 30,5");
    assert.equal(formatCoordinates(20, 30.5, "en"), "20.0; 30.5");

    const utcStr = formatDateTime("2026-12-05T14:05:09Z", "en", "utc");
    assert.ok(utcStr.includes("14:05:09"), `Expected UTC time in ${utcStr}`);
    assert.ok(utcStr.endsWith("UTC"));

    assert.equal(interpolate("Bước {current} / {total}", { current: 2, total: 4 }), "Bước 2 / 4");
  });

  it("maps known robot statuses, control actions, and falls back gracefully on unknown values", () => {
    assert.equal(formatRobotStatus("Moving", "vi"), "Đang di chuyển");
    assert.equal(formatRobotStatus("Moving", "en"), "Moving");
    assert.equal(formatRobotStatus("CustomStatus", "vi"), "CustomStatus");

    assert.equal(formatControlAction("Pause", "vi"), "Tạm dừng");
    assert.equal(formatControlAction("Pause", "en"), "Pause");
    assert.equal(formatTransferStage("awaiting-result", "vi"), "Đang chờ kết quả cuối");
  });
});

describe("P6.5 preference storage & fallback safety", () => {
  it("defaults to VI and Light and handles invalid or unavailable storage", () => {
    assert.equal(DEFAULT_LANGUAGE, "vi");
    assert.equal(DEFAULT_THEME, "light");

    assert.equal(parseStoredLanguage(null), "vi");
    assert.equal(parseStoredLanguage("fr"), "vi");
    assert.equal(parseStoredLanguage("en"), "en");

    assert.equal(parseStoredTheme(undefined), "light");
    assert.equal(parseStoredTheme("neon"), "light");
    assert.equal(parseStoredTheme("dark"), "dark");

    const throwingStorage = {
      getItem(): string | null {
        throw new Error("Quota / blocked");
      },
      setItem(): void {
        throw new Error("Quota / blocked");
      },
    };

    assert.equal(readStoredLanguage(throwingStorage), "vi");
    assert.equal(readStoredTheme(throwingStorage), "light");
    assert.doesNotThrow(() => writeStoredLanguage("en", throwingStorage));
    assert.doesNotThrow(() => writeStoredTheme("dark", throwingStorage));
  });
});

describe("P6.5 Guided Learning playback reducer & cue evaluator", () => {
  it("supports play, pause preserving elapsed, resume, replay, completion, and reduced motion", () => {
    const steps = lessons.server;
    const step = steps[1];
    let state = createInitialPlaybackState();

    state = playbackReducer(state, {
      type: "SELECT_STEP",
      index: 1,
      totalSteps: steps.length,
      autoPlay: true,
    });
    assert.equal(state.stepIndex, 1);
    assert.equal(state.status, "playing");
    assert.equal(state.elapsedMs, 0);

    // Advance 600ms (in 100ms chunks due to delta clamp)
    for (let i = 0; i < 6; i += 1) {
      state = playbackReducer(state, {
        type: "TICK",
        deltaMs: 100,
        stepDurationMs: step.durationMs,
      });
    }
    assert.equal(state.elapsedMs, 600);

    // Pause preserves elapsed
    state = playbackReducer(state, { type: "PAUSE" });
    assert.equal(state.status, "paused");
    assert.equal(state.elapsedMs, 600);

    // Resume continues from 600ms
    state = playbackReducer(state, {
      type: "PLAY",
      stepDurationMs: step.durationMs,
    });
    assert.equal(state.status, "playing");
    assert.equal(state.elapsedMs, 600);

    // Advance until complete
    for (let i = 0; i < 30; i += 1) {
      state = playbackReducer(state, {
        type: "TICK",
        deltaMs: 100,
        stepDurationMs: step.durationMs,
      });
    }
    assert.equal(state.status, "completed");
    assert.equal(state.elapsedMs, step.durationMs);

    // Replay resets to 0 and plays
    state = playbackReducer(state, { type: "REPLAY" });
    assert.equal(state.status, "playing");
    assert.equal(state.elapsedMs, 0);

    // Reduced motion renders static completed scene immediately even at elapsed 0
    const reducedVisuals = evaluateStepVisuals(
      step,
      state,
      true,
      (text) => pickLocalized("vi", text),
    );
    assert.equal(reducedVisuals.active, false);
    assert.ok(
      reducedVisuals.incomingPackets.length === 3,
      "Server streaming push step should show 3 illustrative response packets",
    );
  });
});

describe("P6.5 Live packet queue bounds & deduplication", () => {
  it("deduplicates repeated event keys and enforces bounded queue size", () => {
    const store = createLiveLaneStore(3, 5000);

    store.push("stream1-1", "#1", "response");
    // Same event key (e.g. re-render after switching language/theme) must not duplicate
    store.push("stream1-1", "#1", "response");
    assert.equal(store.getSnapshot().length, 1);

    store.push("stream1-2", "#2", "response");
    store.push("stream1-3", "#3", "response");
    store.push("stream1-4", "#4", "response");
    assert.equal(store.getSnapshot().length, 3);
    assert.deepEqual(
      store.getSnapshot().map((p) => p.id),
      ["stream1-2", "stream1-3", "stream1-4"],
    );

    store.clear(true);
    assert.equal(store.getSnapshot().length, 0);
    store.dispose();
  });
});
