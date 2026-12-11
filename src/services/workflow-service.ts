import { cloneGraph, copyGraph, makeId, validateWorkflow, hasBlockingIssues } from "@/domain/graph";
import type {
  ScenarioKey,
  Workflow,
  WorkflowEdge,
  WorkflowNode,
  WorkflowSettings,
  WorkflowStatus,
  WorkflowVersion,
} from "@/domain/types";
import { templates } from "@/mocks/scenarios";
import { db, latency, ServiceError } from "@/services/mock-db";

export interface WorkflowDraft {
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  settings: WorkflowSettings;
}

export interface NewWorkflowInput extends WorkflowDraft {
  prompt: string;
  scenario: ScenarioKey;
  sampleInput: string;
  source: Workflow["source"];
}

function statusFor(nodes: WorkflowNode[], edges: WorkflowEdge[]): WorkflowStatus {
  if (nodes.length === 0) return "draft";
  const issues = validateWorkflow(nodes, edges);
  if (hasBlockingIssues(issues)) return "draft";
  return issues.length ? "needs-attention" : "ready";
}

function snapshot(
  workflow: WorkflowDraft,
  number: number,
  note: string,
  createdAt: string,
): WorkflowVersion {
  return {
    id: makeId("version"),
    number,
    note,
    createdAt,
    name: workflow.name,
    settings: { ...workflow.settings },
    ...copyGraph(workflow.nodes, workflow.edges),
  };
}

function cleanName(name: string) {
  const trimmed = name.trim().replace(/\s+/g, " ");
  if (trimmed.length < 2)
    throw new ServiceError("Give the workflow a name of at least 2 characters.");
  if (trimmed.length > 80) throw new ServiceError("Keep the name under 80 characters.");
  return trimmed;
}

export const workflowService = {
  async list(): Promise<Workflow[]> {
    await latency();
    return db.read((data) =>
      [...data.workflows].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  },

  async get(id: string): Promise<Workflow | null> {
    await latency(120, 240);
    return db.read((data) => data.workflows.find((workflow) => workflow.id === id) ?? null);
  },

  async create(input: NewWorkflowInput): Promise<Workflow> {
    await latency();
    const now = new Date().toISOString();
    const name = cleanName(input.name);
    const workflow: Workflow = {
      id: makeId("wf"),
      name,
      prompt: input.prompt,
      scenario: input.scenario,
      status: statusFor(input.nodes, input.edges),
      createdAt: now,
      updatedAt: now,
      nodes: input.nodes,
      edges: input.edges,
      settings: input.settings,
      sampleInput: input.sampleInput,
      source: input.source,
      versions: [],
    };
    workflow.versions = [
      snapshot(
        workflow,
        1,
        input.source === "prompt"
          ? "First draft from your prompt"
          : input.source === "template"
            ? "Created from a template"
            : "Created",
        now,
      ),
    ];
    db.write((data) => {
      data.workflows.unshift(workflow);
    });
    return workflow;
  },

  async createBlank(): Promise<Workflow> {
    return this.create({
      name: "Untitled workflow",
      prompt: "",
      scenario: "generic",
      sampleInput: "",
      source: "blank",
      nodes: [],
      edges: [],
      settings: { turnLimit: 6 },
    });
  },

  async createFromTemplate(templateId: string): Promise<Workflow> {
    const template = templates.find((item) => item.id === templateId);
    if (!template) throw new ServiceError("That template is no longer available.");
    const graph = cloneGraph(template.nodes, template.edges);
    return this.create({
      name: template.name,
      prompt: template.prompt,
      scenario: template.scenario,
      sampleInput: template.sampleInput,
      source: "template",
      settings: { turnLimit: template.turnLimit },
      ...graph,
    });
  },

  /** FR-08: saving stores the draft and records a new version. */
  async save(id: string, draft: WorkflowDraft, note = "Saved changes"): Promise<Workflow> {
    await latency(240, 420);
    const name = cleanName(draft.name);
    const now = new Date().toISOString();
    return db.write((data) => {
      const workflow = data.workflows.find((item) => item.id === id);
      if (!workflow) throw new ServiceError("This workflow no longer exists.");
      workflow.name = name;
      workflow.nodes = draft.nodes;
      workflow.edges = draft.edges;
      workflow.settings = draft.settings;
      workflow.updatedAt = now;
      workflow.status = statusFor(draft.nodes, draft.edges);
      const number = (workflow.versions[0]?.number ?? 0) + 1;
      workflow.versions.unshift(snapshot({ ...draft, name }, number, note, now));
      return workflow;
    });
  },

  async rename(id: string, name: string): Promise<Workflow> {
    await latency();
    const clean = cleanName(name);
    return db.write((data) => {
      const workflow = data.workflows.find((item) => item.id === id);
      if (!workflow) throw new ServiceError("This workflow no longer exists.");
      workflow.name = clean;
      workflow.updatedAt = new Date().toISOString();
      return workflow;
    });
  },

  async duplicate(id: string): Promise<Workflow> {
    const source = db.read((data) => data.workflows.find((item) => item.id === id));
    if (!source) throw new ServiceError("This workflow no longer exists.");
    const graph = cloneGraph(source.nodes, source.edges);
    return this.create({
      name: `${source.name} (copy)`.slice(0, 80),
      prompt: source.prompt,
      scenario: source.scenario,
      sampleInput: source.sampleInput,
      source: source.source,
      settings: { ...source.settings },
      ...graph,
    });
  },

  async remove(id: string): Promise<void> {
    await latency();
    db.write((data) => {
      data.workflows = data.workflows.filter((item) => item.id !== id);
      data.tests = data.tests.filter((item) => item.workflowId !== id);
      data.testResults = data.testResults.filter((item) => item.workflowId !== id);
    });
  },

  /** FR-20: restoring saves the chosen version as a new version, so nothing is lost. */
  async restoreVersion(id: string, versionId: string): Promise<Workflow> {
    await latency(240, 420);
    const now = new Date().toISOString();
    return db.write((data) => {
      const workflow = data.workflows.find((item) => item.id === id);
      const chosen = workflow?.versions.find((item) => item.id === versionId);
      if (!workflow || !chosen) throw new ServiceError("That version is no longer available.");
      const graph = copyGraph(chosen.nodes, chosen.edges);
      workflow.nodes = graph.nodes;
      workflow.edges = graph.edges;
      workflow.settings = { ...chosen.settings };
      workflow.name = chosen.name;
      workflow.updatedAt = now;
      workflow.status = statusFor(graph.nodes, graph.edges);
      const number = (workflow.versions[0]?.number ?? 0) + 1;
      workflow.versions.unshift(
        snapshot(workflow, number, `Restored version ${chosen.number}`, now),
      );
      return workflow;
    });
  },
};
