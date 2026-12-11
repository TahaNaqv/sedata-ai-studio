import dagre from "dagre";

import type { NodeKind, WorkflowEdge, WorkflowNode, WorkflowSettings } from "@/domain/types";

export const NODE_WIDTH = 232;
export const NODE_HEIGHT = 96;

export const nodeKindLabel: Record<NodeKind, string> = {
  input: "Input",
  agent: "Agent",
  tool: "Tool",
  condition: "Condition",
  output: "Output",
};

export const nodeKindHint: Record<NodeKind, string> = {
  input: "Where the work starts",
  agent: "An AI helper with one job",
  tool: "Uses a connected app",
  condition: "Chooses the next step",
  output: "The result you review",
};

export interface WorkflowIssue {
  id: string;
  severity: "error" | "warning";
  message: string;
  nodeId?: string;
}

/** FR-09: plain-language checks for missing start/end steps and loose connections. */
export function validateWorkflow(nodes: WorkflowNode[], edges: WorkflowEdge[]): WorkflowIssue[] {
  const issues: WorkflowIssue[] = [];
  const ids = new Set(nodes.map((node) => node.id));

  if (nodes.length === 0) {
    issues.push({
      id: "empty",
      severity: "error",
      message: "Add your first step from the panel to start building.",
    });
    return issues;
  }
  if (!nodes.some((node) => node.kind === "input")) {
    issues.push({
      id: "missing-input",
      severity: "error",
      message: "Add an Input step so the workflow knows where to start.",
    });
  }
  if (!nodes.some((node) => node.kind === "output")) {
    issues.push({
      id: "missing-output",
      severity: "error",
      message: "Add an Output step so there is a clear result to review.",
    });
  }

  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();
  for (const edge of edges) {
    if (!ids.has(edge.source) || !ids.has(edge.target)) continue;
    outgoing.set(edge.source, (outgoing.get(edge.source) ?? 0) + 1);
    incoming.set(edge.target, (incoming.get(edge.target) ?? 0) + 1);
  }

  for (const node of nodes) {
    const hasIn = (incoming.get(node.id) ?? 0) > 0;
    const hasOut = (outgoing.get(node.id) ?? 0) > 0;
    if (nodes.length > 1 && !hasIn && !hasOut) {
      issues.push({
        id: `unconnected-${node.id}`,
        severity: "warning",
        message: `“${node.title}” isn’t connected to any other step.`,
        nodeId: node.id,
      });
      continue;
    }
    if (node.kind !== "input" && !hasIn && nodes.length > 1) {
      issues.push({
        id: `no-in-${node.id}`,
        severity: "warning",
        message: `Nothing leads into “${node.title}”, so it will never run.`,
        nodeId: node.id,
      });
    }
    if (node.kind !== "output" && !hasOut && nodes.length > 1) {
      issues.push({
        id: `no-out-${node.id}`,
        severity: "warning",
        message: `“${node.title}” doesn’t lead anywhere. Connect it to a next step.`,
        nodeId: node.id,
      });
    }
    if (node.kind === "agent" && !node.agentId) {
      issues.push({
        id: `no-agent-${node.id}`,
        severity: "warning",
        message: `Choose which agent does “${node.title}”.`,
        nodeId: node.id,
      });
    }
    if (node.kind === "tool" && !node.integrationId) {
      issues.push({
        id: `no-tool-${node.id}`,
        severity: "warning",
        message: `Choose which app “${node.title}” should use.`,
        nodeId: node.id,
      });
    }
  }
  return issues;
}

export function hasBlockingIssues(issues: WorkflowIssue[]) {
  return issues.some((issue) => issue.severity === "error");
}

/** Lay steps out left to right. Used for generated workflows and templates. */
export function autoLayout(nodes: WorkflowNode[], edges: WorkflowEdge[]): WorkflowNode[] {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: "LR", nodesep: 48, ranksep: 72, marginx: 24, marginy: 24 });
  for (const node of nodes) graph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  for (const edge of edges) graph.setEdge(edge.source, edge.target);
  dagre.layout(graph);
  return nodes.map((node) => {
    const point = graph.node(node.id) as { x: number; y: number } | undefined;
    if (!point) return node;
    return {
      ...node,
      position: {
        x: Math.round(point.x - NODE_WIDTH / 2),
        y: Math.round(point.y - NODE_HEIGHT / 2),
      },
    };
  });
}

let idCounter = 0;
export function makeId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/** Copy a graph with fresh ids so templates and versions never share ids with the source. */
export function cloneGraph(nodes: WorkflowNode[], edges: WorkflowEdge[]) {
  const map = new Map<string, string>();
  const nextNodes = nodes.map((node) => {
    const id = makeId("step");
    map.set(node.id, id);
    return { ...node, id, position: { ...node.position } };
  });
  const nextEdges = edges
    .filter((edge) => map.has(edge.source) && map.has(edge.target))
    .map((edge) => ({
      id: makeId("link"),
      source: map.get(edge.source) ?? edge.source,
      target: map.get(edge.target) ?? edge.target,
    }));
  return { nodes: nextNodes, edges: nextEdges };
}

export function copyGraph(nodes: WorkflowNode[], edges: WorkflowEdge[]) {
  return {
    nodes: nodes.map((node) => ({ ...node, position: { ...node.position } })),
    edges: edges.map((edge) => ({ ...edge })),
  };
}

export type DiffState = "added" | "removed" | "changed" | "same";

export interface NodeDiff {
  node: WorkflowNode;
  state: DiffState;
  changes: string[];
}

export interface GraphDiff {
  nodes: NodeDiff[];
  addedEdges: WorkflowEdge[];
  removedEdges: WorkflowEdge[];
  settingsChanges: string[];
  summary: { added: number; removed: number; changed: number; connections: number };
}

const edgeKey = (edge: WorkflowEdge) => `${edge.source}->${edge.target}`;

/** FR-20: compare an older version (`before`) with a newer one (`after`). */
export function diffGraphs(
  before: { nodes: WorkflowNode[]; edges: WorkflowEdge[]; settings?: WorkflowSettings },
  after: { nodes: WorkflowNode[]; edges: WorkflowEdge[]; settings?: WorkflowSettings },
): GraphDiff {
  const beforeById = new Map(before.nodes.map((node) => [node.id, node]));
  const afterById = new Map(after.nodes.map((node) => [node.id, node]));
  const nodes: NodeDiff[] = [];

  for (const node of after.nodes) {
    const previous = beforeById.get(node.id);
    if (!previous) {
      nodes.push({ node, state: "added", changes: [] });
      continue;
    }
    const changes: string[] = [];
    if (previous.title !== node.title) changes.push(`Renamed from “${previous.title}”`);
    if (previous.description !== node.description) changes.push("Description updated");
    if (previous.agentId !== node.agentId) changes.push("Different agent assigned");
    if ((previous.instructions ?? "") !== (node.instructions ?? ""))
      changes.push("Step instructions updated");
    if (previous.integrationId !== node.integrationId || previous.action !== node.action)
      changes.push("Tool action changed");
    if ((previous.rule ?? "") !== (node.rule ?? "")) changes.push("Rule updated");
    nodes.push({ node, state: changes.length ? "changed" : "same", changes });
  }
  for (const node of before.nodes) {
    if (!afterById.has(node.id)) nodes.push({ node, state: "removed", changes: [] });
  }

  const beforeEdges = new Set(before.edges.map(edgeKey));
  const afterEdges = new Set(after.edges.map(edgeKey));
  const addedEdges = after.edges.filter((edge) => !beforeEdges.has(edgeKey(edge)));
  const removedEdges = before.edges.filter((edge) => !afterEdges.has(edgeKey(edge)));

  const settingsChanges: string[] = [];
  if (before.settings && after.settings && before.settings.turnLimit !== after.settings.turnLimit) {
    settingsChanges.push(
      `Turn limit changed from ${before.settings.turnLimit} to ${after.settings.turnLimit}`,
    );
  }

  return {
    nodes,
    addedEdges,
    removedEdges,
    settingsChanges,
    summary: {
      added: nodes.filter((item) => item.state === "added").length,
      removed: nodes.filter((item) => item.state === "removed").length,
      changed: nodes.filter((item) => item.state === "changed").length,
      connections: addedEdges.length + removedEdges.length,
    },
  };
}

/** Stable comparison used for the Saved / Unsaved changes chip. */
export function graphSignature(
  name: string,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  settings: WorkflowSettings,
) {
  return JSON.stringify({
    name,
    settings,
    nodes: nodes.map((node) => ({
      ...node,
      position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
    })),
    edges: edges.map(({ id, source, target }) => ({ id, source, target })),
  });
}
