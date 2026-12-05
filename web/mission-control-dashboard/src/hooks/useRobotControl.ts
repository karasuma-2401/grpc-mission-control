import { useEffect, useRef, useState } from "react";

import {
  HubConnectionBuilder,
  LogLevel,
  Subject,
  type HubConnection,
} from "@microsoft/signalr";

import type {
  ControlAction,
  ControlInput,
  ControlFrame,
  CommandAck,
} from "../api/robotControl";

export type ControlPhase =
  | "idle"
  | "connecting"
  | "waiting"
  | "open"
  | "closing"
  | "completed"
  | "cancelled"
  | "error";

type ControlState = {
  phase: ControlPhase;
  runSeq: number;

  frame: ControlFrame | null;
  recent: ControlFrame[];

  lastAck: CommandAck | null;
  lastSubmitted: ControlInput | null;

  error: string | null;
};

type ControlRun = {
  connection: HubConnection;
  input: Subject<ControlInput>;

  subscription?: {
    dispose(): void;
  };

  closeTimeout?: ReturnType<typeof setTimeout>;

  ready: boolean;
  closing: boolean;
};

const initialState: ControlState = {
  phase: "idle",
  runSeq: 0,
  frame: null,
  recent: [],
  lastAck: null,
  lastSubmitted: null,
  error: null,
};

function getErrorMessage(
  error: unknown,
): string {
  return error instanceof Error
    ? error.message
    : String(error);
}

function disposeRun(run: ControlRun) {
  if (run.closeTimeout !== undefined) {
    clearTimeout(run.closeTimeout);
  }

  run.subscription?.dispose();

  void run.connection.stop().catch((error) => {
    console.warn("Control session cleanup:", error);
  });
}

export function useRobotControl() {
  const [state, setState] =
    useState<ControlState>(initialState);

  const runRef =
    useRef<ControlRun | null>(null);

  function finish(
    run: ControlRun,
    phase: "completed" | "cancelled" | "error",
    error: string | null = null,
  ) {
    // Ignore events from previous sessions.
    if (runRef.current !== run) return;

    runRef.current = null;

    setState((previous) => ({
      ...previous,
      phase,
      error,
    }));

    disposeRun(run);
  }

  async function openSession() {
    if (runRef.current) return;

    const connection =
      new HubConnectionBuilder()
        .withUrl("/hubs/control")
        .configureLogging(LogLevel.Warning)
        .build();

    const run: ControlRun = {
      connection,
      input: new Subject<ControlInput>(),
      ready: false,
      closing: false,
    };

    runRef.current = run;

    setState((previous) => ({
      ...initialState,
      runSeq: previous.runSeq + 1,
      phase: "connecting",
    }));

    connection.onclose((error) => {
      finish(
        run,
        "error",
        error?.message ??
          "SignalR connection closed unexpectedly.",
      );
    });

    try {
      await connection.start();

      // User may have cancelled while connecting.
      if (runRef.current !== run) {
        disposeRun(run);
        return;
      }

      setState((previous) => ({
        ...previous,
        phase: "waiting",
      }));

      // Send a Subject as input, receive an event stream.
      const subscription = connection
        .stream<ControlFrame>(
          "ControlRobot",
          run.input,
        )
        .subscribe({
          next: (frame) => {
            if (runRef.current !== run) return;

            run.ready = true;

            setState((previous) => ({
              ...previous,

              phase: run.closing
                ? "closing"
                : "open",

              frame,

              recent: [
                frame,
                ...previous.recent,
              ].slice(0, 8),

              lastAck:
                frame.ack ?? previous.lastAck,

              error: null,
            }));
          },

          complete: () => {
            finish(run, "completed");
          },

          error: (error) => {
            finish(
              run,
              "error",
              getErrorMessage(error),
            );
          },
        });

      run.subscription = subscription;

      if (runRef.current !== run) {
        subscription.dispose();
      }
    } catch (error) {
      finish(
        run,
        "error",
        getErrorMessage(error),
      );
    }
  }

  function sendCommand(
    action: ControlAction,
  ) {
    const run = runRef.current;

    if (
      !run ||
      !run.ready ||
      run.closing
    ) {
      return;
    }

    const command: ControlInput = {
      commandId: crypto.randomUUID(),
      robotId: "R1",
      action,
    };

    try {
      // Push a command into the existing SignalR stream.
      run.input.next(command);

      setState((previous) => ({
        ...previous,
        lastSubmitted: command,
      }));
    } catch (error) {
      finish(
        run,
        "error",
        getErrorMessage(error),
      );
    }
  }

  function endSession() {
    const run = runRef.current;

    if (
      !run ||
      !run.ready ||
      run.closing
    ) {
      return;
    }

    run.closing = true;

    setState((previous) => ({
      ...previous,
      phase: "closing",
    }));

    // Safety timeout if graceful completion stalls.
    run.closeTimeout = setTimeout(() => {
      finish(
        run,
        "error",
        "Graceful completion timed out.",
      );
    }, 5000);

    try {
      // End only the outgoing command stream.
      run.input.complete();

      // Keep receiving responses until complete().
    } catch (error) {
      finish(
        run,
        "error",
        getErrorMessage(error),
      );
    }
  }

  function cancelSession() {
    const run = runRef.current;

    if (!run) return;

    finish(run, "cancelled");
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

  const active =
    state.phase === "connecting" ||
    state.phase === "waiting" ||
    state.phase === "open" ||
    state.phase === "closing";

  return {
    ...state,

    active,
    canSend: state.phase === "open",

    openSession,
    sendCommand,
    endSession,
    cancelSession,
  };
}