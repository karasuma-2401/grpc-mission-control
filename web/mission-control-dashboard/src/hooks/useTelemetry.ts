import { useEffect, useRef, useState } from "react";

import {
  HubConnectionBuilder,
  LogLevel,
  type HubConnection,
} from "@microsoft/signalr";

import type { TelemetryFrame } from "../api/robots";

export type TelemetryPhase =
  | "idle"
  | "connecting"
  | "waiting"
  | "watching"
  | "stopped"
  | "completed"
  | "error";

type TelemetryState = {
  phase: TelemetryPhase;
  runSeq: number;
  frame: TelemetryFrame | null;
  recent: TelemetryFrame[];
  error: string | null;
};

type WatchRun = {
  connection: HubConnection;
  subscription?: {
    dispose(): void;
  };
};

const initialState: TelemetryState = {
  phase: "idle",
  runSeq: 0,
  frame: null,
  recent: [],
  error: null,
};

function closeRun(run: WatchRun) {
  run.subscription?.dispose();

  void run.connection.stop().catch((error) => {
    console.warn("SignalR cleanup:", error);
  });
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function useTelemetry() {
  const [state, setState] = useState<TelemetryState>(initialState);

  const runRef = useRef<WatchRun | null>(null);

  async function startWatching(robotId: string) {
    // Prevent duplicate active streams.
    if (runRef.current) return;

    const connection = new HubConnectionBuilder()
      .withUrl("/hubs/telemetry")
      .configureLogging(LogLevel.Warning)
      .build();

    const run: WatchRun = {
      connection,
    };

    runRef.current = run;

    setState((previous) => ({
      phase: "connecting",
      runSeq: previous.runSeq + 1,
      frame: null,
      recent: [],
      error: null,
    }));

    function finish(phase: "completed" | "error", error: string | null = null) {
      // Ignore callbacks from an obsolete stream.
      if (runRef.current !== run) return;

      runRef.current = null;

      setState((previous) => ({
        ...previous,
        phase,
        error,
      }));

      closeRun(run);
    }

    connection.onclose((error) => {
      finish(
        "error",
        error?.message ?? "SignalR connection closed unexpectedly.",
      );
    });

    try {
      await connection.start();

      // User may have stopped while connecting.
      if (runRef.current !== run) {
        closeRun(run);
        return;
      }

      setState((previous) => ({
        ...previous,
        phase: "waiting",
      }));

      const subscription = connection
        .stream<TelemetryFrame>("WatchTelemetry", robotId)
        .subscribe({
          next: (frame) => {
            if (runRef.current !== run) return;

            setState((previous) => ({
              ...previous,
              phase: "watching",
              frame,
              recent: [frame, ...previous.recent].slice(0, 6),
              error: null,
            }));
          },

          complete: () => {
            finish("completed");
          },

          error: (error) => {
            finish("error", getErrorMessage(error));
          },
        });

      run.subscription = subscription;

      if (runRef.current !== run) {
        subscription.dispose();
      }
    } catch (error) {
      finish("error", getErrorMessage(error));
    }
  }

  function stopWatching() {
    const run = runRef.current;

    if (!run) return;

    // Invalidate before disposing the connection.
    runRef.current = null;

    closeRun(run);

    setState((previous) => ({
      ...previous,
      phase: "stopped",
      error: null,
    }));
  }

  useEffect(() => {
    return () => {
      const run = runRef.current;

      runRef.current = null;

      if (run) {
        closeRun(run);
      }
    };
  }, []);

  const active =
    state.phase === "connecting" ||
    state.phase === "waiting" ||
    state.phase === "watching";

  return {
    ...state,
    active,
    startWatching,
    stopWatching,
  };
}
