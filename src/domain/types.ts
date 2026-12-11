/**
 * Domain model for the Sedata.AI frontend.
 *
 * These types describe what the UI needs. In Phase 1 they are filled by the mock services in
 * `src/services`; a real backend only has to return the same shapes.
 */

export type NodeKind = "input" | "agent" | "tool" | "condition" | "output";

export type ScenarioKey =
  "study" | "essay" | "email" | "sales" | "client-sales" | "support-refund" | "generic";

export interface Position {
  x: number;
  y: number;
}

export interface WorkflowNode {
  id: string;
  kind: NodeKind;
  title: string;
  description: string;
  position: Position;
  /** Agent steps: the library agent doing the work. */
  agentId?: string;
  /** Agent steps: optional extra guidance just for this step. */
  instructions?: string;
  /** Tool steps: which connected app is used. */
  integrationId?: string;
  /** Tool steps: which permitted action is used, e.g. "Read rows". */
  action?: string;
  /** Condition steps: the plain-language rule that is checked. */
  rule?: string;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  /** Optional branch label, e.g. "Urgent" after a Condition step. */
  label?: string;
}

export interface WorkflowSettings {
  /** The message hub stops a run once agents have taken this many turns. */
  turnLimit: number;
}

export type WorkflowStatus = "draft" | "ready" | "needs-attention";

export interface WorkflowVersion {
  id: string;
  number: number;
  note: string;
  createdAt: string;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  settings: WorkflowSettings;
}

export interface Workflow {
  id: string;
  name: string;
  /** The plain-language request the workflow was made from. */
  prompt: string;
  scenario: ScenarioKey;
  status: WorkflowStatus;
  createdAt: string;
  updatedAt: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  settings: WorkflowSettings;
  /** Newest first. */
  versions: WorkflowVersion[];
  sampleInput: string;
  source: "prompt" | "template" | "blank" | "sample";
}

export type AgentColor = "cobalt" | "coral" | "teal" | "violet" | "amber" | "sky";

export interface Agent {
  id: string;
  name: string;
  role: string;
  description: string;
  instructions: string;
  modelId: string;
  /** Integration ids this agent may use. */
  toolIds: string[];
  color: AgentColor;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  note: string;
}

export interface Integration {
  id: string;
  name: string;
  category: string;
  description: string;
  /** Actions agents may use once connected. */
  actions: string[];
  /** Plain-language permission notes shown before connecting. */
  permissions: string[];
  connected: boolean;
  connectedAs?: string;
  connectedAt?: string;
  brand: "gmail" | "sheets" | "shopify" | "slack" | "notion" | "docs" | "calendar" | "search";
}

export type NodeRunStatus = "waiting" | "running" | "completed" | "failed" | "skipped" | "stopped";

/** Final states only. A run never reports success unless it reached an Output step. */
export type RunStatus = "completed" | "failed" | "stopped" | "turn-limit";

export type LiveRunStatus = "idle" | "running" | RunStatus;

export type RunEventKind =
  | "input"
  | "message"
  | "handoff"
  | "tool-call"
  | "tool-result"
  | "decision"
  | "error"
  | "output"
  | "system";

export interface RunActor {
  name: string;
  kind: "user" | "agent" | "tool" | "hub" | "system";
  color?: AgentColor;
  nodeId?: string;
}

export interface RunEvent {
  id: string;
  at: string;
  turn: number;
  kind: RunEventKind;
  from: RunActor;
  to?: RunActor;
  text: string;
  nodeId?: string;
}

export interface RunFailure {
  nodeId?: string;
  title: string;
  detail: string;
  fix: string;
  link?: { label: string; to: "/integrations" | "/agents" };
}

export interface Run {
  id: string;
  workflowId: string;
  workflowName: string;
  trigger: "manual" | "test";
  testName?: string;
  input: string;
  status: RunStatus;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  turnsUsed: number;
  turnLimit: number;
  events: RunEvent[];
  nodeStates: Record<string, NodeRunStatus>;
  output?: string;
  failure?: RunFailure;
}

export type TestCheckKind = "completes" | "within-turns" | "output-includes" | "uses-tool";

export interface TestCheck {
  id: string;
  kind: TestCheckKind;
  value?: string;
}

export interface TestScenario {
  id: string;
  workflowId: string;
  name: string;
  input: string;
  checks: TestCheck[];
  createdAt: string;
}

export interface TestCheckResult {
  checkId: string;
  label: string;
  passed: boolean;
  reason: string;
}

export interface TestResult {
  id: string;
  scenarioId: string;
  workflowId: string;
  runId: string;
  ranAt: string;
  passed: boolean;
  checks: TestCheckResult[];
}

export interface Session {
  name: string;
  email: string;
  signedInAt: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  audience: "Students" | "Teachers" | "Small business" | "Office";
  scenario: ScenarioKey;
  prompt: string;
  sampleInput: string;
  turnLimit: number;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}
