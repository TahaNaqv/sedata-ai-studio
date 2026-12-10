import type { AgentRecord, IntegrationRecord, NodeKind, WorkflowEdge, WorkflowNode, WorkflowRecord } from "@/lib/demo-data";

export interface WorkflowIssue {
  code: "missing-input" | "missing-output" | "unconnected-node" | "invalid-edge";
  message: string;
}

export function validateWorkflowGraph(nodes: WorkflowNode[], edges: WorkflowEdge[]): WorkflowIssue[] {
  const issues: WorkflowIssue[] = [];
  const nodeIds = new Set(nodes.map((node) => node.id));
  if (!nodes.some((node) => node.type === "input")) {
    issues.push({ code: "missing-input", message: "Add an Input step so your workflow knows what to start with." });
  }
  if (!nodes.some((node) => node.type === "output")) {
    issues.push({ code: "missing-output", message: "Add an Output step so there is a clear result to review." });
  }
  for (const edge of edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      issues.push({ code: "invalid-edge", message: "A connection points to a step that no longer exists." });
    }
  }
  if (nodes.length > 1) {
    const connected = new Set(edges.flatMap((edge) => [edge.source, edge.target]));
    for (const node of nodes) {
      if (!connected.has(node.id)) {
        issues.push({ code: "unconnected-node", message: `${node.title} is not connected to another step.` });
      }
    }
  }
  return issues;
}

export interface SimulationAction {
  id: string;
  title: string;
  agentName: string;
  message: string;
  eventKind: "agent" | "tool" | "handoff";
  error?: string;
}

function integrationForTool(node: WorkflowNode, integrations: IntegrationRecord[]) {
  const text = `${node.title} ${node.description}`.toLowerCase();
  const key = text.includes("shopify") || text.includes("order") ? "shopify"
    : text.includes("sheet") || text.includes("catalog") || text.includes("spreadsheet") ? "sheets"
    : text.includes("gmail") ? "gmail"
    : text.includes("search") ? "web-search"
    : null;
  return key ? integrations.find((integration) => integration.id === key) : undefined;
}

export function buildSimulationActions(
  workflow: WorkflowRecord,
  input: string,
  integrations: IntegrationRecord[],
  agents: AgentRecord[],
): SimulationAction[] {
  const actions: SimulationAction[] = [];
  const ordered = [...workflow.nodes].sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
  for (const node of ordered) {
    if (node.type === "agent") {
      const agent = agents.find((item) => item.id === node.agentId);
      const name = agent?.name ?? node.title;
      actions.push({
        id: `agent-${node.id}`,
        title: `Prepare ${name.toLowerCase()} response`,
        agentName: name,
        message: `Reviewed the request and prepared the next useful step. Input: “${input.trim()}”`,
        eventKind: "agent",
      });
    }
    if (node.type === "tool") {
      const integration = integrationForTool(node, integrations);
      const name = integration?.name ?? node.title;
      actions.push({
        id: `tool-${node.id}`,
        title: `Use ${name}`,
        agentName: name,
        message: integration ? `Checked the sample ${integration.name} connection using read-only demo data.` : "Checked the sample tool using demo data.",
        eventKind: "tool",
        ...(integration && !integration.connected ? { error: `${integration.name} is not connected in this demo. Connect it in Integrations, then try again.` } : {}),
      });
    }
    if (node.type === "condition") {
      actions.push({
        id: `handoff-${node.id}`,
        title: "Choose the next step",
        agentName: "Workflow coordinator",
        message: "Checked the request and routed the work to the next connected step.",
        eventKind: "handoff",
      });
    }
  }
  if (actions.length === 0) {
    actions.push({ id: "sample-step", title: "Review the request", agentName: "Sedata.AI", message: "Reviewed the provided information and prepared a sample response.", eventKind: "agent" });
  }
  return actions;
}

export function createSimulationOutput(workflow: WorkflowRecord, input: string, status: "Completed" | "Failed" | "Stopped"): string {
  if (status === "Failed") return "The run could not finish because a required sample connection is unavailable. No external action was performed.";
  if (status === "Stopped") return "You stopped this run before all steps were complete. This result is partial and is not marked as successful.";
  const title = workflow.name.toLowerCase();
  if (title.includes("study") || title.includes("quiz")) {
    return `## Study pack\n\n### Summary\n${input.trim()}\n\n### Practice questions\n1. What are the main ideas in these notes?\n2. How do the key concepts connect?\n3. Which detail would be useful to explain in your own words?\n\n*Sample output for review. No AI service was called.*`;
  }
  if (title.includes("refund") || title.includes("support")) {
    return `## Reply draft\n\nThanks for getting in touch. I reviewed your request: “${input.trim()}”\n\nI’ve prepared the order details for a team member to review. No refund or store change was made.`;
  }
  if (title.includes("client") || title.includes("product")) {
    return `## Product shortlist\n\nBased on: “${input.trim()}”\n\n- Option A — sample catalog match\n- Option B — another option to compare\n\n*Sample results only. Confirm product details before making a decision.*`;
  }
  return `## Draft result\n\nHere is a first draft based on your request: “${input.trim()}”\n\nThe workflow steps completed using sample data. Review this result before using it.`;
}

export const nodeKindLabels: Record<NodeKind, string> = {
  input: "Input",
  agent: "Agent",
  tool: "Tool",
  condition: "Condition",
  output: "Output",
};