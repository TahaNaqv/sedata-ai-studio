import { autoLayout, cloneGraph, makeId } from "@/domain/graph";
import { materializeRun, planRun, type RunPlan } from "@/domain/simulation";
import { evaluateChecks } from "@/domain/testing";
import type {
  Run,
  ScenarioKey,
  TestCheck,
  TestResult,
  TestScenario,
  WorkflowEdge,
  WorkflowNode,
  WorkflowSettings,
} from "@/domain/types";
import { genericAgentLines, scenarioScripts, templateForScenario } from "@/mocks/scenarios";
import { db, latency, ServiceError } from "@/services/mock-db";
import type { NewWorkflowInput } from "@/services/workflow-service";

export interface RunnableWorkflow {
  id: string;
  name: string;
  scenario: ScenarioKey;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  settings: WorkflowSettings;
}

export const runService = {
  async list(): Promise<Run[]> {
    await latency();
    return db.read((data) => [...data.runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
  },

  async get(id: string): Promise<Run | null> {
    await latency(120, 240);
    return db.read((data) => data.runs.find((run) => run.id === id) ?? null);
  },

  /** Work out what a run will do, using the current agents and app connections. */
  plan(
    workflow: RunnableWorkflow,
    input: string,
    options: { simulateFailure?: boolean } = {},
  ): RunPlan {
    const { agents, integrations } = db.read((data) => ({
      agents: data.agents,
      integrations: data.integrations,
    }));
    return planRun({
      workflow,
      agents,
      integrations,
      input,
      script: scenarioScripts[workflow.scenario],
      fallbackLines: genericAgentLines,
      ...(options.simulateFailure ? { simulateFailure: true } : {}),
    });
  },

  async record(run: Run): Promise<Run> {
    db.write((data) => {
      data.runs.unshift(run);
    });
    return run;
  },
};

export type TestScenarioInput = Pick<TestScenario, "name" | "input" | "checks">;

export const testService = {
  async list(workflowId: string): Promise<{ scenarios: TestScenario[]; results: TestResult[] }> {
    await latency();
    return db.read((data) => ({
      scenarios: data.tests.filter((test) => test.workflowId === workflowId),
      results: data.testResults
        .filter((result) => result.workflowId === workflowId)
        .sort((a, b) => b.ranAt.localeCompare(a.ranAt)),
    }));
  },

  async save(workflowId: string, input: TestScenarioInput, id?: string): Promise<TestScenario> {
    await latency(200, 360);
    if (input.name.trim().length < 3) throw new ServiceError("Give the test a short name.", "name");
    if (input.input.trim().length < 5) {
      throw new ServiceError("Add the input this test should use.", "input");
    }
    if (input.checks.length === 0) throw new ServiceError("Add at least one check.", "checks");
    const checks: TestCheck[] = input.checks.map((check) => ({
      ...check,
      id: check.id || makeId("check"),
    }));
    return db.write((data) => {
      if (id) {
        const existing = data.tests.find((test) => test.id === id);
        if (!existing) throw new ServiceError("This test no longer exists.");
        existing.name = input.name.trim();
        existing.input = input.input.trim();
        existing.checks = checks;
        return existing;
      }
      const created: TestScenario = {
        id: makeId("test"),
        workflowId,
        name: input.name.trim(),
        input: input.input.trim(),
        checks,
        createdAt: new Date().toISOString(),
      };
      data.tests.push(created);
      return created;
    });
  },

  async remove(id: string): Promise<void> {
    await latency();
    db.write((data) => {
      data.tests = data.tests.filter((test) => test.id !== id);
      data.testResults = data.testResults.filter((result) => result.scenarioId !== id);
    });
  },

  /** Replays a saved test against the saved workflow and scores every check. */
  async run(scenarioId: string): Promise<TestResult> {
    await latency(700, 1100);
    const { test, workflow, integrations } = db.read((data) => {
      const found = data.tests.find((item) => item.id === scenarioId);
      return {
        test: found,
        workflow: data.workflows.find((item) => item.id === found?.workflowId),
        integrations: data.integrations,
      };
    });
    if (!test || !workflow) throw new ServiceError("This test or its workflow no longer exists.");
    const plan = runService.plan(workflow, test.input);
    const startedAt = Date.now() - plan.steps.reduce((sum, step) => sum + step.delayMs, 0);
    const run = materializeRun(plan, {
      id: makeId("run"),
      workflowId: workflow.id,
      workflowName: workflow.name,
      input: test.input,
      trigger: "test",
      testName: test.name,
      startedAt,
    });
    const checks = evaluateChecks(run, test.checks, integrations);
    const result: TestResult = {
      id: makeId("result"),
      scenarioId: test.id,
      workflowId: workflow.id,
      runId: run.id,
      ranAt: new Date().toISOString(),
      passed: checks.every((check) => check.passed),
      checks,
    };
    db.write((data) => {
      data.runs.unshift(run);
      data.testResults.unshift(result);
    });
    return result;
  },
};

/* ------------------------------------------------------------------------------------------ */

const scenarioRules: Array<{ scenario: ScenarioKey; words: RegExp }> = [
  { scenario: "support-refund", words: /\b(refund|money back|order status|return)\b/i },
  { scenario: "client-sales", words: /\b(laptop|catalog|catalogue|product|budget|shopper)\b/i },
  { scenario: "essay", words: /\b(essay|rubric|grade|grading|marking|assignment)\b/i },
  { scenario: "study", words: /\b(lecture|notes|quiz|study|revise|revision|flashcard)\b/i },
  { scenario: "email", words: /\b(email|emails|inbox|customer message|reply|replies)\b/i },
  { scenario: "sales", words: /\b(sales|weekly report|numbers|revenue|kpi)\b/i },
];

function titleFromPrompt(prompt: string) {
  const words = prompt
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)
    .join(" ");
  if (!words) return "My new workflow";
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** FR-04/05: simulated "AI" generation — picks the closest sample workflow for a prompt. */
export const generationService = {
  detectScenario(prompt: string): ScenarioKey {
    return scenarioRules.find((rule) => rule.words.test(prompt))?.scenario ?? "generic";
  },

  async generate(prompt: string): Promise<NewWorkflowInput> {
    const clean = prompt.trim();
    if (clean.length < 12) {
      throw new ServiceError("Add a little more detail — a full sentence works best.");
    }
    const scenario = this.detectScenario(clean);
    const template = templateForScenario(scenario);
    if (template) {
      const graph = cloneGraph(template.nodes, template.edges);
      return {
        name: template.name,
        prompt: clean,
        scenario,
        sampleInput: template.sampleInput,
        source: "prompt",
        settings: { turnLimit: template.turnLimit },
        ...graph,
      };
    }
    const nodes: WorkflowNode[] = [
      {
        id: "in",
        kind: "input",
        title: "Your request",
        description: "What you want done",
        position: { x: 0, y: 0 },
      },
      {
        id: "plan",
        kind: "agent",
        title: "Plan the work",
        description: "Breaks the task into clear steps",
        agentId: "task-planner",
        position: { x: 0, y: 0 },
      },
      {
        id: "write",
        kind: "agent",
        title: "Write the first draft",
        description: "Turns the plan into a tidy draft",
        agentId: "draft-writer",
        position: { x: 0, y: 0 },
      },
      {
        id: "out",
        kind: "output",
        title: "Draft result",
        description: "Ready for your review",
        position: { x: 0, y: 0 },
      },
    ];
    const edges: WorkflowEdge[] = [
      { id: "a", source: "in", target: "plan" },
      { id: "b", source: "plan", target: "write" },
      { id: "c", source: "write", target: "out" },
    ];
    const graph = cloneGraph(autoLayout(nodes, edges), edges);
    return {
      name: titleFromPrompt(clean),
      prompt: clean,
      scenario: "generic",
      sampleInput: clean,
      source: "prompt",
      settings: { turnLimit: 6 },
      ...graph,
    };
  },
};
