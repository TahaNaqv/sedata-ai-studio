import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CirclePlay,
  FlaskConical,
  MessagesSquare,
  RotateCcw,
  Square,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import { useEffect, useState } from "react";

import { EmptyState } from "@/components/page";
import { ActivityFeed } from "@/components/run/activity-feed";
import { RunOutcome } from "@/components/run/run-outcome";
import { RunStatusBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ReadOnlyFlow } from "@/components/workflow/read-only-flow";
import { hasBlockingIssues, type WorkflowIssue } from "@/domain/graph";
import type {
  Agent,
  Integration,
  Workflow,
  WorkflowEdge,
  WorkflowNode,
  WorkflowSettings,
} from "@/domain/types";
import type { PlayerState } from "@/features/workflow/use-run-player";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

export function RunTab({
  workflow,
  name,
  nodes,
  edges,
  settings,
  agents,
  integrations,
  issues,
  dirty,
  player,
  onStart,
  onStop,
  onReset,
}: {
  workflow: Workflow;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  settings: WorkflowSettings;
  agents: Agent[];
  integrations: Integration[];
  issues: WorkflowIssue[];
  dirty: boolean;
  player: PlayerState;
  onStart: (input: string, simulateFailure: boolean) => void;
  onStop: () => void;
  onReset: () => void;
}) {
  const [input, setInput] = useState("");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const running = player.status === "running";
  const finished = !running && player.status !== "idle";
  const blocked = hasBlockingIssues(issues);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, [running]);

  const elapsed = player.startedAt ? (player.endedAt ?? now) - player.startedAt : 0;
  const activeAgentNode = running
    ? nodes.find((node) => node.kind === "agent" && player.nodeStates[node.id] === "running")
    : undefined;
  const thinkingAgent = activeAgentNode?.agentId
    ? agents.find((agent) => agent.id === activeAgentNode.agentId)
    : undefined;

  const start = () => {
    if (input.trim().length < 3) {
      setError(
        "Type what the agents should work on (at least a few words), or use the sample input.",
      );
      return;
    }
    setError("");
    onStart(input.trim(), simulateFailure);
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-1 overflow-y-auto xl:grid-cols-[340px_minmax(0,1fr)_400px] xl:overflow-hidden">
      {/* Controls ---------------------------------------------------------------------- */}
      <section
        className="space-y-5 border-b border-border bg-card p-5 xl:overflow-y-auto xl:border-b-0 xl:border-r"
        aria-label="Run controls"
      >
        <div>
          <h2 className="font-display text-base font-bold">Test this workflow</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Runs use sample data only. No AI model or real app is contacted.
          </p>
        </div>

        {dirty ? (
          <p className="flex items-start gap-2 rounded-lg bg-status-running/8 px-3 py-2 text-xs leading-5 ring-1 ring-status-running/25">
            <TriangleAlert
              className="mt-0.5 size-3.5 shrink-0 text-status-running"
              aria-hidden="true"
            />
            You’re testing unsaved changes. Save them in Build to keep them.
          </p>
        ) : null}

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <Label htmlFor="run-input">What should the agents work on?</Label>
            {workflow.sampleInput ? (
              <button
                type="button"
                className="whitespace-nowrap text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                disabled={running}
                onClick={() => {
                  setInput(workflow.sampleInput);
                  setError("");
                }}
              >
                Use sample input
              </button>
            ) : null}
          </div>
          <Textarea
            id="run-input"
            value={input}
            disabled={running}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Describe the task or paste an example…"
            rows={5}
            maxLength={1000}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "run-input-error" : undefined}
            className="resize-y bg-background"
          />
          {error ? (
            <p id="run-input-error" role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex items-start justify-between gap-3 rounded-xl bg-subtle p-3 ring-1 ring-border">
          <div>
            <Label htmlFor="simulate-failure" className="flex items-center gap-1.5">
              <FlaskConical className="size-3.5 text-coral-ink" aria-hidden="true" /> Simulate a
              failure
            </Label>
            <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
              Makes one step fail on purpose, so you can see how errors are explained.
            </p>
          </div>
          <Switch
            id="simulate-failure"
            checked={simulateFailure}
            disabled={running}
            onCheckedChange={setSimulateFailure}
          />
        </div>

        {blocked ? (
          <p
            role="alert"
            className="rounded-lg bg-status-failed/6 px-3 py-2 text-xs leading-5 text-status-failed ring-1 ring-status-failed/25"
          >
            Fix the checks in Build first:{" "}
            {issues.find((issue) => issue.severity === "error")?.message}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {running ? (
            <Button variant="outline" onClick={onStop} className="flex-1">
              <Square className="fill-current" /> Stop run
            </Button>
          ) : (
            <Button onClick={start} disabled={blocked} className="flex-1">
              <CirclePlay /> {finished ? "Run again" : "Start run"}
            </Button>
          )}
          {finished ? (
            <Button variant="ghost" onClick={onReset} aria-label="Clear this run">
              <RotateCcw /> Clear
            </Button>
          ) : null}
        </div>

        <dl className="grid grid-cols-3 gap-2 text-center" aria-live="polite">
          <div className="rounded-xl bg-subtle p-2.5 ring-1 ring-border">
            <dt className="text-[11px] text-muted-foreground">Status</dt>
            <dd className="mt-1 flex justify-center">
              <RunStatusBadge status={player.status} className="px-2 py-0.5 text-[11px]" />
            </dd>
          </div>
          <div className="rounded-xl bg-subtle p-2.5 ring-1 ring-border">
            <dt className="text-[11px] text-muted-foreground">Turns</dt>
            <dd
              key={player.turn}
              className="mt-1 font-display text-sm font-bold tabular-nums animate-counter-tick"
            >
              {player.turn} / {player.turnLimit || settings.turnLimit}
            </dd>
          </div>
          <div className="rounded-xl bg-subtle p-2.5 ring-1 ring-border">
            <dt className="text-[11px] text-muted-foreground">Time</dt>
            <dd className="mt-1 font-display text-sm font-bold tabular-nums">
              {player.startedAt ? formatDuration(elapsed) : "—"}
            </dd>
          </div>
        </dl>
        <TurnMeter used={player.turn} limit={player.turnLimit || settings.turnLimit} />

        {finished && player.status !== "idle" && player.status !== "running" ? (
          <div className="space-y-3">
            <div className={player.status === "completed" ? "animate-output-reveal" : undefined}>
              <RunOutcome status={player.status} output={player.output} failure={player.failure} />
            </div>
            {player.runId ? (
              <Button asChild variant="link" className="h-auto px-0 text-xs">
                <Link to="/history/$runId" params={{ runId: player.runId }}>
                  View full run details <ArrowRight />
                </Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Canvas ------------------------------------------------------------------------ */}
      <section
        className="relative h-[420px] min-h-0 border-b border-border xl:h-full xl:border-b-0"
        aria-label="Live workflow"
      >
        <div className="absolute left-3 top-3 z-10 rounded-full border border-border bg-card/90 px-3 py-1 text-xs font-semibold shadow-card backdrop-blur">
          {name}
        </div>
        <ReadOnlyFlow
          label={`Live view of ${name}`}
          nodes={nodes}
          edges={edges}
          agents={agents}
          integrations={integrations}
          nodeStates={player.status === "idle" ? undefined : player.nodeStates}
          activeEdgeId={player.activeEdgeId}
          doneEdgeIds={player.doneEdgeIds}
        />
      </section>

      {/* Activity ---------------------------------------------------------------------- */}
      <section
        className="flex min-h-[360px] flex-col border-border bg-background xl:min-h-0 xl:border-l"
        aria-label="Agent messages"
      >
        <div className="flex items-center gap-2 border-b border-border bg-card px-5 py-3.5">
          <MessagesSquare className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Agent messages</h2>
          <span className="ml-auto text-[11px] text-muted-foreground">Oldest first</span>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {player.events.length ? (
            <ActivityFeed
              events={player.events}
              integrations={integrations}
              autoScroll
              thinkingAgent={thinkingAgent}
            />
          ) : (
            <EmptyState
              icon={WandSparkles}
              title="Messages appear here"
              description="Start a run to watch each agent take its turn, hand work over through the message hub and use its tools."
            />
          )}
        </div>
      </section>
    </div>
  );
}

function TurnMeter({ used, limit }: { used: number; limit: number }) {
  const percent = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Turn limit used</span>
        <span className="tabular-nums">{percent}%</span>
      </div>
      <div
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Turn limit used"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500",
            percent >= 100 ? "bg-status-running" : "bg-primary",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
