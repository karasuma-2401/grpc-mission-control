import { useEffect, useRef, useState } from "react";

import {
  runBenchmark,
  type DatasetSize,
  type BenchmarkReport,
} from "../api/benchmark";

type BenchmarkPhase = "idle" | "running" | "completed" | "cancelled" | "error";

type BenchmarkState = {
  phase: BenchmarkPhase;

  report: BenchmarkReport | null;

  error: string | null;
};

const initialState: BenchmarkState = {
  phase: "idle",
  report: null,
  error: null,
};

export function useBenchmark() {
  const [state, setState] = useState<BenchmarkState>(initialState);

  const runRef = useRef<AbortController | null>(null);

  async function start(count: DatasetSize) {
    if (runRef.current) return;

    const controller = new AbortController();

    runRef.current = controller;

    setState({
      phase: "running",
      report: null,
      error: null,
    });

    try {
      const report = await runBenchmark(count, controller.signal);

      if (runRef.current !== controller) return;

      setState({
        phase: "completed",
        report,
        error: null,
      });
    } catch (error) {
      if (runRef.current !== controller) return;

      setState({
        phase: "error",

        report: null,

        error: error instanceof Error ? error.message : "Benchmark failed.",
      });
    } finally {
      if (runRef.current === controller) {
        runRef.current = null;
      }
    }
  }

  function cancel() {
    const controller = runRef.current;

    if (!controller) return;

    runRef.current = null;

    controller.abort();

    setState({
      phase: "cancelled",
      report: null,
      error: null,
    });
  }

  function clear() {
    if (runRef.current) return;

    setState(initialState);
  }

  useEffect(() => {
    return () => {
      const controller = runRef.current;

      runRef.current = null;

      controller?.abort();
    };
  }, []);

  return {
    ...state,

    active: state.phase === "running",

    start,
    cancel,
    clear,
  };
}
