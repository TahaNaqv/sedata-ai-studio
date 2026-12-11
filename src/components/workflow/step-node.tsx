import { Handle, MarkerType, Position, type Edge, type Node, type NodeProps } from "@xyflow/react";
import {
  Bot,
  FileCheck2,
  GitBranch,
  Inbox,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { AgentAvatar, IntegrationLogo } from "@/components/identity";
import { nodeStatusMeta } from "@/components/status";
import { nodeKindLabel, type DiffState } from "@/domain/graph";
import type {
  Agent,
  Integration,
  NodeKind,
  NodeRunStatus,
  WorkflowEdge,
  WorkflowNode,
} from "@/domain/types";
import { modelName } from "@/mocks/catalog";
import { cn } from "@/lib/utils";

export type StepNodeData = {
  step: WorkflowNode;
  agent?: Agent | undefined;
  integration?: Integration | undefined;
  runStatus?: NodeRunStatus | undefined;
  diff?: DiffState | undefined;
  issue?: string | undefined;
  appearIndex?: number | undefined;
};

export type StepFlowNode = Node<StepNodeData, "step">;

export const kindMeta: Record<
  NodeKind,
  { icon: LucideIcon; tile: string; label: string; stripe: string; swatch: string }
> = {
  input: {
    icon: Inbox,
    tile: "bg-node-input/12 text-node-input",
    label: "text-node-input",
    stripe: "bg-node-input",
    swatch: "bg-node-input",
  },
  agent: {
    icon: Bot,
    tile: "bg-node-agent/10 text-node-agent",
    label: "text-node-agent",
    stripe: "bg-node-agent",
    swatch: "bg-node-agent",
  },
  tool: {
    icon: Wrench,
    tile: "bg-node-tool/12 text-node-tool",
    label: "text-node-tool",
    stripe: "bg-node-tool",
    swatch: "bg-node-tool",
  },
  condition: {
    icon: GitBranch,
    tile: "bg-node-condition/15 text-[oklch(0.52_0.13_62)]",
    label: "text-[oklch(0.52_0.13_62)]",
    stripe: "bg-node-condition",
    swatch: "bg-node-condition",
  },
  output: {
    icon: FileCheck2,
    tile: "bg-node-output/10 text-node-output",
    label: "text-node-output",
    stripe: "bg-node-output",
    swatch: "bg-node-output",
  },
};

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
  added: { text: "Added", className: "bg-status-completed text-white" },
  removed: { text: "Removed", className: "bg-status-failed text-white" },
  changed: { text: "Changed", className: "bg-status-running text-white" },
};

function KindIcon({ kind }: { kind: NodeKind }) {
  const meta = kindMeta[kind];
  const Icon = meta.icon;
  if (kind === "condition") {
    return (
      <span className="relative flex size-8 shrink-0 items-center justify-center">
        <span className={cn("absolute size-6 rotate-45 rounded-[5px]", meta.tile)} />
        <Icon className="relative size-3.5 text-[oklch(0.52_0.13_62)]" aria-hidden="true" />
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
        "relative w-[232px] overflow-hidden rounded-xl border border-border bg-card text-left shadow-card transition-shadow",
        selected && "ring-2 ring-primary shadow-raised",
        runStatus && statusRing[runStatus],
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

export const nodeTypes = { step: StepNode };

export function toFlowNode(
  step: WorkflowNode,
  context: { agents: Agent[]; integrations: Integration[] },
  extra: Partial<StepNodeData> = {},
): StepFlowNode {
  return {
    id: step.id,
    type: "step",
    position: step.position,
    data: {
      step,
      agent: step.agentId ? context.agents.find((agent) => agent.id === step.agentId) : undefined,
      integration: step.integrationId
        ? context.integrations.find((integration) => integration.id === step.integrationId)
        : undefined,
      ...extra,
    },
  };
}

export function toFlowEdge(
  edge: WorkflowEdge,
  options: { className?: string; animated?: boolean; color?: string } = {},
): Edge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: "smoothstep",
    ...(edge.label
      ? {
          label: edge.label,
          labelStyle: { fontSize: 11, fontWeight: 600, fill: "var(--color-muted-foreground)" },
          labelBgStyle: { fill: "var(--color-card)" },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 6,
        }
      : {}),
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 16,
      height: 16,
      color: options.color ?? "oklch(0.72 0.02 258)",
    },
    ...(options.className ? { className: options.className } : {}),
    ...(options.animated ? { animated: true } : {}),
  };
}
