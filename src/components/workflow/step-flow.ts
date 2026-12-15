import { MarkerType, type Edge, type Node } from "@xyflow/react";

import { StepNode } from "@/components/workflow/step-node";
import type { DiffState } from "@/domain/graph";
import type { Agent, Integration, NodeRunStatus, WorkflowEdge, WorkflowNode } from "@/domain/types";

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
  options: { className?: string; animated?: boolean; color?: string; delay?: number } = {},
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
    ...(options.delay !== undefined ? { style: { animationDelay: `${options.delay}ms` } } : {}),
  };
}
