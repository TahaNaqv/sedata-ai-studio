import { Handle, Position, type NodeProps } from "@xyflow/react";
import { TriangleAlert } from "lucide-react";

import { AgentAvatar, IntegrationLogo } from "@/components/identity";
import { nodeStatusMeta } from "@/components/status-meta";
import type { StepFlowNode, StepNodeData } from "@/components/workflow/step-flow";
import { kindMeta } from "@/components/workflow/step-kind";
import { nodeKindLabel, type DiffState } from "@/domain/graph";
import type { NodeKind, NodeRunStatus } from "@/domain/types";
import { modelName } from "@/mocks/catalog";
import { cn } from "@/lib/utils";

const statusRing: Partial<Record<NodeRunStatus, string>> = {
  running: "ring-2 ring-status-running animate-status-pulse",
  completed: "ring-2 ring-status-completed/70",
  failed: "ring-2 ring-status-failed",
  stopped: "ring-2 ring-border",
  skipped: "opacity-55",
  waiting: "opacity-85",
};

const diffRing: Record<DiffState, string> = {
  added: "ring-2 ring-status-completed",
  removed: "ring-2 ring-status-failed opacity-70 border-dashed",
  changed: "ring-2 ring-status-running",
  same: "",
};

const diffLabel: Record<Exclude<DiffState, "same">, { text: string; className: string }> = {
  added: { text: "Added", className: "bg-status-completed text-on-status" },
  removed: { text: "Removed", className: "bg-status-failed text-on-status" },
  changed: { text: "Changed", className: "bg-status-running text-on-status" },
};

function KindIcon({ kind }: { kind: NodeKind }) {
  const meta = kindMeta[kind];
  const Icon = meta.icon;
  if (kind === "condition") {
    return (
      <span className="relative flex size-8 shrink-0 items-center justify-center">
        <span className={cn("absolute size-6 rotate-45 rounded-[5px]", meta.tile)} />
        <Icon className="relative size-3.5 text-node-condition-ink" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", meta.tile)}>
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}

export function StepCard({
  data,
  selected = false,
  className,
}: {
  data: StepNodeData;
  selected?: boolean;
  className?: string;
}) {
  const { step, agent, integration, runStatus, diff, issue } = data;
  const meta = kindMeta[step.kind];
  const status = runStatus ? nodeStatusMeta[runStatus] : null;
  const StatusIcon = status?.icon;

  return (
    <div
      className={cn(
        "relative w-[232px] overflow-hidden rounded-xl border border-border bg-card text-left shadow-card transition-[box-shadow,transform] duration-300",
        selected && "scale-[1.015] ring-2 ring-primary shadow-raised",
        runStatus && statusRing[runStatus],
        runStatus === "completed" && "animate-success-pop",
        runStatus === "failed" && "animate-failure-shake",
        diff && diffRing[diff],
        data.appearIndex !== undefined && "animate-node-in",
        className,
      )}
      style={
        data.appearIndex !== undefined
          ? { animationDelay: `${data.appearIndex * 140}ms` }
          : undefined
      }
    >
      <span className={cn("absolute inset-x-0 top-0 h-[3px]", meta.stripe)} aria-hidden="true" />
      <div className="flex items-start gap-2.5 px-3 pb-1 pt-3.5">
        <KindIcon kind={step.kind} />
        <div className="min-w-0 flex-1">
          <p className={cn("text-[10px] font-bold uppercase tracking-[0.08em]", meta.label)}>
            {nodeKindLabel[step.kind]}
          </p>
          <p className="truncate text-[13px] font-semibold leading-5 text-foreground">
            {step.title}
          </p>
        </div>
        {status && StatusIcon ? (
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full",
              runStatus === "running" && "bg-status-running/12 text-status-running",
              runStatus === "completed" && "bg-status-completed/12 text-status-completed",
              runStatus === "failed" && "bg-status-failed/12 text-status-failed",
              (runStatus === "waiting" || runStatus === "skipped" || runStatus === "stopped") &&
                "bg-muted text-muted-foreground",
            )}
            title={status.label}
          >
            <StatusIcon
              className={cn("size-3.5", runStatus === "running" && "animate-spin")}
              aria-hidden="true"
            />
            <span className="sr-only">Status: {status.label}</span>
          </span>
        ) : issue ? (
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-status-running/12 text-status-running"
            title={issue}
          >
            <TriangleAlert className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Warning: {issue}</span>
          </span>
        ) : null}
      </div>
      <p className="line-clamp-2 min-h-8 px-3 pb-2.5 text-[11.5px] leading-4 text-muted-foreground">
        {step.description || "Add a short description of this step"}
      </p>
      {step.kind === "agent" ? (
        <div className="flex items-center gap-2 border-t border-border bg-subtle px-3 py-2">
          {agent ? (
            <>
              <AgentAvatar name={agent.name} color={agent.color} size="xs" />
              <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-foreground">
                {agent.name}
              </span>
              <span className="shrink-0 rounded-md bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground ring-1 ring-border">
                {modelName(agent.modelId)}
              </span>
            </>
          ) : (
            <span className="text-[11px] font-medium text-status-running">Choose an agent</span>
          )}
        </div>
      ) : null}
      {step.kind === "tool" ? (
        <div className="flex items-center gap-2 border-t border-border bg-subtle px-3 py-2">
          {integration ? (
            <>
              <IntegrationLogo brand={integration.brand} size="sm" />
              <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-foreground">
                {step.action ?? integration.actions[0]}
              </span>
              {!integration.connected ? (
                <span className="shrink-0 text-[10px] font-semibold text-status-failed">
                  Not connected
                </span>
              ) : null}
            </>
          ) : (
            <span className="text-[11px] font-medium text-status-running">Choose an app</span>
          )}
        </div>
      ) : null}
      {step.kind === "condition" && step.rule ? (
        <div className="border-t border-border bg-subtle px-3 py-2 text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">If </span>
          <span className="line-clamp-1 inline">{step.rule}</span>
        </div>
      ) : null}
      {diff && diff !== "same" ? (
        <span
          className={cn(
            "absolute right-2 top-2 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide",
            diffLabel[diff].className,
          )}
        >
          {diffLabel[diff].text}
        </span>
      ) : null}
    </div>
  );
}

export function StepNode({ data, selected }: NodeProps<StepFlowNode>) {
  const { kind } = data.step;
  return (
    <>
      {kind !== "input" ? <Handle type="target" position={Position.Left} /> : null}
      <StepCard data={data} selected={selected} />
      {kind !== "output" ? <Handle type="source" position={Position.Right} /> : null}
    </>
  );
}
