import { useCallback, useEffect, useRef, useState } from "react";

import { makeId } from "@/domain/graph";
import { materializeRun, type RunPlan } from "@/domain/simulation";
import type { LiveRunStatus, NodeRunStatus, Run, RunEvent, RunFailure } from "@/domain/types";
import { runService } from "@/services";

export interface PlayerState {
  status: LiveRunStatus;
  nodeStates: Record<string, NodeRunStatus>;
  events: RunEvent[];
  activeEdgeId: string | null;
  doneEdgeIds: string[];
  turn: number;
  turnLimit: number;
  startedAt: number | null;
  endedAt: number | null;
  output?: string | undefined;
  failure?: RunFailure | undefined;
  runId?: string | undefined;
}

const idle: PlayerState = {
  status: "idle",
  nodeStates: {},
  events: [],
  activeEdgeId: null,
  doneEdgeIds: [],
  turn: 0,
  turnLimit: 0,
  startedAt: null,
  endedAt: null,
};

interface Meta {
  workflowId: string;
  workflowName: string;
  input: string;
}

/**
 * Plays a planned run back in real time (FR-14 to FR-17). The finished run — completed, failed,
 * stopped or stopped by the turn limit — is saved to run history either way.
 */
export function useRunPlayer(onFinished?: (run: Run) => void) {
  const [state, setState] = useState<PlayerState>(idle);
  const abortRef = useRef<AbortController | null>(null);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const start = useCallback((plan: RunPlan, meta: Meta) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const runId = makeId("run");
    const startedAt = Date.now();
    const stepTimes: number[] = [];
    let applied = -1;
    const events: RunEvent[] = [];

    setState({
      ...idle,
      status: "running",
      turnLimit: plan.turnLimit,
      startedAt,
      runId,
      nodeStates: Object.fromEntries(
        Object.keys(plan.steps[0]?.nodeStates ?? {}).map((id) => [id, "waiting" as NodeRunStatus]),
      ),
    });

    const apply = (index: number) => {
      const step = plan.steps[index];
      if (!step) return;
      const now = Date.now();
      stepTimes.push(now);
      applied = index;
      step.events.forEach((event, eventIndex) => {
        events.push({
          ...event,
          id: `${runId}-e${index}-${eventIndex}`,
          at: new Date(now).toISOString(),
        });
      });
      setState((previous) => ({
        ...previous,
        nodeStates: step.nodeStates,
        events: [...events],
        activeEdgeId: step.activeEdgeId,
        doneEdgeIds: step.doneEdgeIds,
        turn: step.turn,
      }));
    };

    const finish = (stopped: boolean) => {
      const endedAt = Date.now();
      const run = materializeRun(
        plan,
        { id: runId, ...meta, trigger: "manual", startedAt },
        { stepTimes, endedAt, ...(stopped ? { stoppedAfter: Math.max(0, applied) } : {}) },
      );
      setState((previous) => ({
        ...previous,
        status: run.status,
        nodeStates: run.nodeStates,
        events: run.events,
        activeEdgeId: null,
        endedAt,
        output: run.output,
        failure: run.failure,
      }));
      void runService.record(run).then(() => finishedRef.current?.(run));
    };

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, ms);
        controller.signal.addEventListener(
          "abort",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true },
        );
      });

    void (async () => {
      apply(0);
      for (let index = 1; index < plan.steps.length; index += 1) {
        await wait(plan.steps[index]?.delayMs ?? 400);
        if (controller.signal.aborted) {
          finish(true);
          return;
        }
        apply(index);
      }
      await wait(250);
      // Every step already played, so the run's own result stands even if Stop came late.
      finish(false);
    })();
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState(idle);
  }, []);

  // Leaving the screen mid-run stops it cleanly; the partial run is still recorded.
  useEffect(() => () => abortRef.current?.abort(), []);

  return { state, start, stop, reset };
}
