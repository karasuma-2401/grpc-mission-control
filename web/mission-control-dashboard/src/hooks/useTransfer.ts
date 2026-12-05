import { useEffect, useRef, useState } from "react";

import {
  HubConnectionBuilder,
  LogLevel,
  type HubConnection,
} from "@microsoft/signalr";

import type { TransferMode, TransferFrame } from "../api/transfer";

export type TransferPhase =
  | "idle"
  | "connecting"
  | "running"
  | "finished"
  | "cancelled"
  | "error";

type TransferState = {
  phase: TransferPhase;
  frame: TransferFrame | null;
  error: string | null;
};

type TransferHistory = Partial<Record<TransferMode, TransferFrame>>;

type TransferRun = {
  connection: HubConnection;

  subscription?: {
    dispose(): void;
  };

  terminalReceived: boolean;
};

const initialState: TransferState = {
  phase: "idle",
  frame: null,
  error: null,
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function disposeRun(run: TransferRun) {
  run.subscription?.dispose();

  void run.connection.stop().catch((error) => {
    console.warn("Transfer cleanup:", error);
  });
}

export function useTransfer() {
  const [state, setState] = useState<TransferState>(initialState);

  const [history, setHistory] = useState<TransferHistory>({});

  const runRef = useRef<TransferRun | null>(null);

  function finish(
    run: TransferRun,
    phase: "finished" | "cancelled" | "error",
    error: string | null = null,
  ) {
    if (runRef.current !== run) return;

    runRef.current = null;

    setState((previous) => ({
      ...previous,
      phase,
      error,
    }));

    disposeRun(run);
  }

  async function runExperiment(mode: TransferMode) {
    if (runRef.current) return;

    const connection = new HubConnectionBuilder()
      .withUrl("/hubs/transfer")
      .configureLogging(LogLevel.Warning)
      .build();

    const run: TransferRun = {
      connection,
      terminalReceived: false,
    };

    runRef.current = run;

    setState({
      phase: "connecting",
      frame: null,
      error: null,
    });

    connection.onclose((error) => {
      finish(
        run,
        "error",
        error?.message ?? "Transfer connection closed unexpectedly.",
      );
    });

    try {
      await connection.start();

      if (runRef.current !== run) {
        disposeRun(run);
        return;
      }

      setState((previous) => ({
        ...previous,
        phase: "running",
      }));

      const subscription = connection
        .stream<TransferFrame>("RunExperiment", mode)
        .subscribe({
          next: (frame) => {
            if (runRef.current !== run) return;

            const isTerminal =
              frame.phase === "success" || frame.phase === "failed";

            if (isTerminal) {
              run.terminalReceived = true;

              // Store the actual result, including failures.
              setHistory((previous) => ({
                ...previous,
                [mode]: frame,
              }));
            }

            setState((previous) => ({
              ...previous,
              frame,
              error: null,
            }));
          },

          complete: () => {
            if (!run.terminalReceived) {
              finish(run, "error", "Transfer ended without a final result.");

              return;
            }

            finish(run, "finished");
          },

          error: (error) => {
            finish(run, "error", getErrorMessage(error));
          },
        });

      run.subscription = subscription;

      if (runRef.current !== run) {
        subscription.dispose();
      }
    } catch (error) {
      finish(run, "error", getErrorMessage(error));
    }
  }

  function cancel() {
    const run = runRef.current;

    if (!run) return;

    // If a terminal server frame was already observed before SignalR completed,
    // settle truthfully as finished instead of misreporting the outcome as cancelled.
    finish(run, run.terminalReceived ? "finished" : "cancelled");
  }

  function clearView() {
    if (runRef.current) return;

    setState(initialState);
  }

  function clearHistory() {
    if (runRef.current) return;

    setHistory({});
    setState(initialState);
  }

  useEffect(() => {
    return () => {
      const run = runRef.current;

      runRef.current = null;

      if (run) {
        disposeRun(run);
      }
    };
  }, []);

  const active = state.phase === "connecting" || state.phase === "running";

  return {
    ...state,

    active,
    history,

    runExperiment,
    cancel,
    clearView,
    clearHistory,
  };
}
