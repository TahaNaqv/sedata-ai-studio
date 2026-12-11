import { Link } from "@tanstack/react-router";
import {
  Clock,
  FlaskConical,
  MousePointerClick,
  Play,
  Repeat2,
  SearchX,
  Shapes,
  TriangleAlert,
} from "lucide-react";
import { useMemo } from "react";

import { kindMeta } from "@/components/workflow/step-kind";
import { nodeKindLabel } from "@/domain/graph";
import { AgentAvatar, IntegrationLogo } from "@/components/identity";
import {
  Breadcrumbs,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Page,
  Skeleton,
} from "@/components/page";
import { ActivityFeed } from "@/components/run/activity-feed";
import { RunOutcome } from "@/components/run/run-outcome";
import { NodeStatusBadge, RunStatusBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import type {
  Agent,
  Integration,
  NodeRunStatus,
  Run,
  RunEvent,
  Workflow,
  WorkflowNode,
} from "@/domain/types";
import { useAgents, useIntegrations, useRun, useWorkflow } from "@/hooks/use-data";
import { formatDateTime, formatDuration, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

export function RunDetailPage({ runId }: { runId: string }) {
  const run = useRun(runId);

  if (run.isPending) {
    return (
      <Page>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-9 w-96 max-w-full" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </Page>
    );
  }
  if (run.isError) return <ErrorState onRetry={() => void run.refetch()} />;
  if (!run.data) {
    return (
      <EmptyState
        icon={SearchX}
        title="We couldn’t find that run"
        description="It may have been removed when the demo data was reset."
        className="py-24"
      >
        <Button asChild>
          <Link to="/history">Back to run history</Link>
        </Button>
      </EmptyState>
    );
  }
  return <RunDetail run={run.data} />;
}

interface TimelineStep {
  id: string;
  title: string;
  node?: WorkflowNode | undefined;
  status: NodeRunStatus;
  events: RunEvent[];
}

function buildTimeline(run: Run, workflow: Workflow | null | undefined): TimelineStep[] {
  const order: string[] = [];
  for (const event of run.events) {
    if (event.nodeId && !order.includes(event.nodeId)) order.push(event.nodeId);
  }
  for (const id of Object.keys(run.nodeStates)) if (!order.includes(id)) order.push(id);

  return order.map((id) => {
    const node = workflow?.nodes.find((item) => item.id === id);
    const events = run.events.filter((event) => event.nodeId === id);
    const fallback = events.find((event) => event.from.nodeId === id)?.from.name ?? "Step";
    return {
      id,
      title: node?.title ?? fallback,
      node,
      // A finished run has no "waiting" steps: anything that never started was skipped.
      status: run.nodeStates[id] === "waiting" ? "skipped" : (run.nodeStates[id] ?? "skipped"),
      events,
    };
  });
}

function RunDetail({ run }: { run: Run }) {
  const workflow = useWorkflow(run.workflowId);
  const agents = useAgents();
  const integrations = useIntegrations();
  const timeline = useMemo(() => buildTimeline(run, workflow.data), [run, workflow.data]);
  const workflowExists = Boolean(workflow.data);

  return (
    <Page>
      <Breadcrumbs
        items={[{ label: "Run history", to: "/history" }, { label: run.workflowName }]}
      />
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold sm:text-[28px]">{run.workflowName}</h1>
            <RunStatusBadge status={run.status} />
          </div>
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Started</dt>
              <Clock className="size-4" aria-hidden="true" />
              <dd>{formatDateTime(run.startedAt)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Duration</dt>
              <Play className="size-4" aria-hidden="true" />
              <dd>{formatDuration(run.durationMs)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Turns used</dt>
              <Repeat2 className="size-4" aria-hidden="true" />
              <dd>
                {run.turnsUsed} of {run.turnLimit} turns
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Started by</dt>
              {run.trigger === "test" ? (
                <FlaskConical className="size-4" aria-hidden="true" />
              ) : (
                <MousePointerClick className="size-4" aria-hidden="true" />
              )}
              <dd>
                {run.trigger === "test" ? `Saved test: ${run.testName ?? ""}` : "Started by you"}
              </dd>
            </div>
          </dl>
        </div>
        {workflowExists ? (
          <div className="flex shrink-0 gap-2">
            <Button asChild variant="outline">
              <Link to="/workflow/$id" params={{ id: run.workflowId }} search={{ tab: "build" }}>
                <Shapes /> Open workflow
              </Link>
            </Button>
            <Button asChild>
              <Link to="/workflow/$id" params={{ id: run.workflowId }} search={{ tab: "run" }}>
                <Play /> Run again
              </Link>
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">This workflow has since been deleted.</p>
        )}
      </header>

      <div className="mt-6 rounded-xl border border-border bg-subtle px-4 py-3 text-sm">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Input
        </span>
        <p className="mt-1 whitespace-pre-wrap">{run.input}</p>
      </div>

      <RunOutcome status={run.status} output={run.output} failure={run.failure} className="mt-6" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Steps" description={plural(timeline.length, "step")} />
          <ol className="px-5 py-4">
            {timeline.map((step, index) => (
              <TimelineItem
                key={step.id}
                step={step}
                last={index === timeline.length - 1}
                run={run}
                agents={agents.data ?? []}
                integrations={integrations.data ?? []}
              />
            ))}
          </ol>
        </Card>

        <Card className="min-w-0">
          <CardHeader
            title="Full conversation"
            description="Every message, handoff through the message hub, and app action, in order."
          />
          <div
            className="max-h-[720px] overflow-y-auto px-4 py-4 sm:px-5"
            tabIndex={0}
            role="region"
            aria-label="Full conversation"
          >
            <ActivityFeed events={run.events} integrations={integrations.data ?? []} />
          </div>
        </Card>
      </div>
    </Page>
  );
}

function TimelineItem({
  step,
  last,
  run,
  agents,
  integrations,
}: {
  step: TimelineStep;
  last: boolean;
  run: Run;
  agents: Agent[];
  integrations: Integration[];
}) {
  const kind = step.node?.kind;
  const meta = kind ? kindMeta[kind] : null;
  const Icon = meta?.icon;
  const agent = step.node?.agentId
    ? agents.find((item) => item.id === step.node?.agentId)
    : undefined;
  const app = step.node?.integrationId
    ? integrations.find((item) => item.id === step.node?.integrationId)
    : undefined;
  const failed = step.status === "failed";
  const summary =
    step.events.find(
      (event) =>
        event.kind === "message" || event.kind === "tool-result" || event.kind === "decision",
    )?.text ??
    (step.status === "skipped" || step.status === "waiting"
      ? "Didn’t run in this path."
      : undefined);

  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!last ? (
        <span className="absolute bottom-0 left-[15px] top-9 w-px bg-border" aria-hidden="true" />
      ) : null}
      <span
        className={cn(
          "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg",
          meta?.tile ?? "bg-muted text-muted-foreground",
          (step.status === "skipped" || step.status === "waiting") && "opacity-50",
        )}
      >
        {agent ? (
          <AgentAvatar name={agent.name} color={agent.color} size="sm" />
        ) : app ? (
          <IntegrationLogo brand={app.brand} size="sm" />
        ) : Icon ? (
          <Icon className="size-4" aria-hidden="true" />
        ) : null}
      </span>
      <div
        className={cn(
          "min-w-0 flex-1",
          failed && "rounded-lg border border-status-failed/30 bg-status-failed/5 p-3 -mt-1",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">{step.title}</p>
          <NodeStatusBadge status={step.status} />
        </div>
        {meta ? (
          <p className="text-xs text-muted-foreground">
            {kind ? nodeKindLabel[kind] : ""}
            {agent ? ` · ${agent.name}` : ""}
            {app ? ` · ${app.name}${step.node?.action ? ` · ${step.node.action}` : ""}` : ""}
          </p>
        ) : null}
        {summary ? (
          <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-muted-foreground">{summary}</p>
        ) : null}
        {failed && run.failure && (!run.failure.nodeId || run.failure.nodeId === step.id) ? (
          <div className="mt-2 text-xs leading-5">
            <p className="flex items-start gap-1.5 font-semibold text-status-failed">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {run.failure.detail}
            </p>
            <p className="mt-1">
              <span className="font-semibold">How to fix: </span>
              {run.failure.fix}
            </p>
            {run.failure.link ? (
              <Button asChild size="sm" variant="outline" className="mt-2 h-7">
                <Link to={run.failure.link.to}>{run.failure.link.label}</Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}
