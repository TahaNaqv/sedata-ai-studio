import { describe, expect, it } from "vitest";

import { diffGraphs, hasBlockingIssues, validateWorkflow } from "@/domain/graph";
import { materializeRun, planRun, type SimulationInput } from "@/domain/simulation";
import { evaluateChecks } from "@/domain/testing";
import type { WorkflowNode } from "@/domain/types";
import { seedAgents, seedIntegrations } from "@/mocks/catalog";
import { genericAgentLines, scenarioScripts, templates } from "@/mocks/scenarios";
import { buildSeedState } from "@/services/seed";

const now = Date.parse("2026-01-15T10:00:00Z");
const template = (id: string) => {
  const found = templates.find((item) => item.id === id);
  if (!found) throw new Error(`Missing template ${id}`);
  return found;
};

function context(id: string, overrides: Partial<SimulationInput> = {}): SimulationInput {
  const tpl = template(id);
  return {
    workflow: {
      id: "wf-test",
      name: tpl.name,
      nodes: tpl.nodes,
      edges: tpl.edges,
      settings: { turnLimit: tpl.turnLimit },
    },
    agents: seedAgents(now),
    integrations: seedIntegrations(now),
    input: tpl.sampleInput,
    script: scenarioScripts[tpl.scenario],
    fallbackLines: genericAgentLines,
    ...overrides,
  };
}

describe("validateWorkflow", () => {
  it("accepts every template without blocking issues", () => {
    for (const tpl of templates) {
      expect(hasBlockingIssues(validateWorkflow(tpl.nodes, tpl.edges)), tpl.id).toBe(false);
    }
  });

  it("flags an empty workflow and a missing output", () => {
    expect(hasBlockingIssues(validateWorkflow([], []))).toBe(true);
    const input: WorkflowNode = {
      id: "a",
      kind: "input",
      title: "In",
      description: "",
      position: { x: 0, y: 0 },
    };
    const issues = validateWorkflow([input], []);
    expect(issues.some((issue) => /output/i.test(issue.message))).toBe(true);
  });

  it("flags an agent step with no agent chosen", () => {
    const tpl = template("tpl-study");
    const nodes = tpl.nodes.map((node) => {
      if (node.kind !== "agent") return node;
      const { agentId: _removed, ...rest } = node;
      return rest;
    });
    const issues = validateWorkflow(nodes, tpl.edges);
    expect(issues.some((issue) => issue.id.startsWith("no-agent-") && issue.nodeId)).toBe(true);
  });
});

describe("diffGraphs", () => {
  it("reports added, removed, changed steps and connection changes", () => {
    const tpl = template("tpl-study");
    const [first, ...rest] = tpl.nodes;
    const renamed = rest.map((node, index) => (index === 0 ? { ...node, title: "Renamed" } : node));
    const added: WorkflowNode = {
      id: "extra",
      kind: "agent",
      title: "Extra",
      description: "",
      position: { x: 0, y: 0 },
    };
    const after = {
      nodes: [...renamed, added],
      edges: tpl.edges.filter((edge) => edge.source !== first!.id),
      settings: { turnLimit: tpl.turnLimit + 2 },
    };
    const diff = diffGraphs(
      { nodes: tpl.nodes, edges: tpl.edges, settings: { turnLimit: tpl.turnLimit } },
      after,
    );

    expect(diff.summary.added).toBe(1);
    expect(diff.summary.removed).toBe(1);
    expect(diff.summary.changed).toBe(1);
    expect(diff.summary.connections).toBeGreaterThan(0);
    expect(diff.settingsChanges).toHaveLength(1);
  });

  it("finds no changes between identical graphs", () => {
    const tpl = template("tpl-essay");
    const diff = diffGraphs(tpl, tpl);
    expect(diff.summary).toEqual({ added: 0, removed: 0, changed: 0, connections: 0 });
  });
});

describe("planRun", () => {
  it("completes a workflow that reaches its output step", () => {
    const plan = planRun(context("tpl-essay"));
    expect(plan.status).toBe("completed");
    expect(plan.output).toBeTruthy();
    expect(plan.turnsUsed).toBeLessThanOrEqual(plan.turnLimit);
  });

  it("routes every agent handoff through the message hub", () => {
    const plan = planRun(context("tpl-client-sales"));
    const events = plan.steps.flatMap((step) => step.events);
    const handoffs = events.filter((event) => event.kind === "handoff");
    expect(handoffs.length).toBe(plan.turnsUsed);
    expect(handoffs.every((event) => event.from.kind === "hub" || event.to)).toBe(true);
  });

  it("stops with turn-limit (not success) when the agents run out of turns", () => {
    const plan = planRun(context("tpl-client-sales", { turnLimit: 1 }));
    expect(plan.status).toBe("turn-limit");
    expect(plan.output).toBeUndefined();
    expect(plan.turnsUsed).toBe(1);
  });

  it("fails clearly when an app the workflow needs isn't connected", () => {
    const integrations = seedIntegrations(now).map((app) => ({ ...app, connected: false }));
    const plan = planRun(context("tpl-sales", { integrations }));
    expect(plan.status).toBe("failed");
    expect(plan.failure?.fix).toBeTruthy();
    expect(plan.failure?.link?.to).toBe("/integrations");
  });

  it("fails when an agent is paused", () => {
    const agents = seedAgents(now).map((agent) => ({ ...agent, active: false }));
    const plan = planRun(context("tpl-essay", { agents }));
    expect(plan.status).toBe("failed");
  });

  it("records a stopped run with partial progress", () => {
    const plan = planRun(context("tpl-study"));
    const run = materializeRun(
      plan,
      {
        id: "run-1",
        workflowId: "wf-test",
        workflowName: "Study",
        input: "notes",
        trigger: "manual",
        startedAt: now,
      },
      {
        stepTimes: plan.steps.map((_, index) => now + index * 500),
        stoppedAfter: 1,
        endedAt: now + 1200,
      },
    );
    expect(run.status).toBe("stopped");
    expect(run.output).toBeUndefined();
    expect(Object.values(run.nodeStates)).not.toContain("running");
  });
});

describe("evaluateChecks", () => {
  it("passes and fails checks with reasons", () => {
    const ctx = context("tpl-client-sales");
    const plan = planRun(ctx);
    const run = materializeRun(plan, {
      id: "run-2",
      workflowId: "wf-test",
      workflowName: "Sales",
      input: ctx.input,
      trigger: "test",
      startedAt: now,
    });
    const results = evaluateChecks(
      run,
      [
        { id: "c1", kind: "completes" },
        { id: "c2", kind: "within-turns", value: "1" },
      ],
      ctx.integrations,
    );
    expect(results[0]?.passed).toBe(true);
    expect(results[1]?.passed).toBe(false);
    expect(results[1]?.reason).toBeTruthy();
  });
});

describe("seed data", () => {
  it("builds a consistent demo workspace", () => {
    const state = buildSeedState(now);
    expect(state.workflows.length).toBeGreaterThanOrEqual(6);
    const workflowIds = new Set(state.workflows.map((workflow) => workflow.id));
    expect(state.runs.every((run) => workflowIds.has(run.workflowId))).toBe(true);
    expect(state.tests.every((test) => workflowIds.has(test.workflowId))).toBe(true);
    const statuses = new Set(state.runs.map((run) => run.status));
    for (const status of ["completed", "failed", "stopped", "turn-limit"] as const) {
      expect(statuses.has(status)).toBe(true);
    }
    expect(state.testResults.some((result) => result.passed)).toBe(true);
    expect(state.testResults.some((result) => !result.passed)).toBe(true);
  });
});
