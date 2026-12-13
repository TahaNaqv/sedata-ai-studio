import { copyGraph } from "@/domain/graph";
import { materializeRun, planRun } from "@/domain/simulation";
import { evaluateChecks } from "@/domain/testing";
import type {
  Agent,
  Integration,
  Run,
  ScenarioKey,
  TestResult,
  TestScenario,
  Workflow,
  WorkflowEdge,
  WorkflowNode,
  WorkflowVersion,
} from "@/domain/types";
import { seedAgents, seedIntegrations } from "@/mocks/catalog";
import { genericAgentLines, scenarioScripts, templateForScenario } from "@/mocks/scenarios";
import type { DbState } from "@/services/mock-db";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function iso(ms: number) {
  return new Date(ms).toISOString();
}

function version(
  workflow: Pick<Workflow, "name" | "settings">,
  id: string,
  number: number,
  note: string,
  createdAt: number,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): WorkflowVersion {
  const graph = copyGraph(nodes, edges);
  return {
    id,
    number,
    note,
    createdAt: iso(createdAt),
    name: workflow.name,
    settings: { ...workflow.settings },
    ...graph,
  };
}

function workflowFromScenario(
  id: string,
  scenario: ScenarioKey,
  createdAt: number,
  updatedAt: number,
  overrides: Partial<Workflow> = {},
): Workflow {
  const template = templateForScenario(scenario);
  if (!template) throw new Error(`Missing template for ${scenario}`);
  const graph = copyGraph(template.nodes, template.edges);
  const base: Workflow = {
    id,
    name: template.name,
    prompt: template.prompt,
    scenario,
    status: "ready",
    createdAt: iso(createdAt),
    updatedAt: iso(updatedAt),
    ...graph,
    settings: { turnLimit: template.turnLimit },
    versions: [],
    sampleInput: template.sampleInput,
    source: "sample",
  };
  const merged = { ...base, ...overrides };
  if (merged.versions.length === 0) {
    merged.versions = [
      version(merged, `${id}-v1`, 1, "First version", updatedAt, merged.nodes, merged.edges),
    ];
  }
  return merged;
}

function simulate(
  workflow: Workflow,
  agents: Agent[],
  integrations: Integration[],
  startedAt: number,
  options: {
    id: string;
    input?: string;
    turnLimit?: number;
    stoppedAfter?: number;
    trigger?: Run["trigger"];
    testName?: string;
  },
): Run {
  const input = options.input ?? workflow.sampleInput;
  const plan = planRun({
    workflow,
    agents,
    integrations,
    input,
    script: scenarioScripts[workflow.scenario],
    fallbackLines: genericAgentLines,
    ...(options.turnLimit !== undefined ? { turnLimit: options.turnLimit } : {}),
  });
  const meta = {
    id: options.id,
    workflowId: workflow.id,
    workflowName: workflow.name,
    input,
    trigger: options.trigger ?? ("manual" as const),
    ...(options.testName ? { testName: options.testName } : {}),
    startedAt,
  };
  if (options.stoppedAfter !== undefined) {
    const times: number[] = [];
    let clock = startedAt;
    for (const step of plan.steps) {
      clock += step.delayMs;
      times.push(clock);
    }
    return materializeRun(plan, meta, {
      stepTimes: times,
      stoppedAfter: options.stoppedAfter,
      endedAt: (times[options.stoppedAfter] ?? clock) + 600,
    });
  }
  return materializeRun(plan, meta);
}

export function buildSeedState(now: number): DbState {
  const agents = seedAgents(now);
  const integrations = seedIntegrations(now);

  // Lecture notes: three saved versions so Compare has something to show.
  const study = workflowFromScenario("wf-study", "study", now - 9 * DAY, now - 2 * DAY);
  const studyAll = copyGraph(study.nodes, study.edges);
  const pick = (ids: string[]) => studyAll.nodes.filter((node) => ids.includes(node.id));
  const v1Nodes = pick(["input", "summary", "output"]);
  const v1Edges: WorkflowEdge[] = [
    { id: "s-v1-a", source: "input", target: "summary" },
    { id: "s-v1-b", source: "summary", target: "output" },
  ];
  const v2Nodes = pick(["input", "summary", "quiz", "output"]).map((node) =>
    node.id === "summary" ? { ...node, description: "Finds the main ideas" } : node,
  );
  const v2Edges: WorkflowEdge[] = [
    { id: "s-v2-a", source: "input", target: "summary" },
    { id: "s-v2-b", source: "summary", target: "quiz" },
    { id: "s-v2-c", source: "quiz", target: "output" },
  ];
  study.versions = [
    version(
      study,
      "wf-study-v3",
      3,
      "Saves the study pack to Google Docs",
      now - 2 * DAY,
      study.nodes,
      study.edges,
    ),
    version(study, "wf-study-v2", 2, "Added a quiz maker", now - 5 * DAY, v2Nodes, v2Edges),
    version(
      study,
      "wf-study-v1",
      1,
      "First draft from your prompt",
      now - 9 * DAY,
      v1Nodes,
      v1Edges,
    ),
  ];

  const essay = workflowFromScenario("wf-essay", "essay", now - 8 * DAY, now - 3 * DAY);
  const email = workflowFromScenario("wf-email", "email", now - 7 * DAY, now - 2 * DAY);
  const sales = workflowFromScenario("wf-sales", "sales", now - 6 * DAY, now - 1 * DAY, {
    status: "needs-attention",
  });

  const clientSales = workflowFromScenario(
    "wf-client-sales",
    "client-sales",
    now - 4 * DAY,
    now - 6 * HOUR,
  );
  const csFirst = clientSales.nodes.filter((node) => node.id !== "catalog");
  clientSales.versions = [
    version(
      { ...clientSales, settings: { turnLimit: 6 } },
      "wf-client-sales-v2",
      2,
      "Salesman now checks the product catalog",
      now - 6 * HOUR,
      clientSales.nodes,
      clientSales.edges,
    ),
    version(
      { ...clientSales, settings: { turnLimit: 4 } },
      "wf-client-sales-v1",
      1,
      "First version from the template",
      now - 4 * DAY,
      csFirst,
      [
        { id: "cs-v1-a", source: "input", target: "client" },
        { id: "cs-v1-b", source: "client", target: "salesman", label: "Requirements" },
        { id: "cs-v1-c", source: "salesman", target: "client", label: "Options" },
        { id: "cs-v1-d", source: "client", target: "output", label: "Decision" },
      ],
    ),
  ];

  const supportRefund = workflowFromScenario(
    "wf-support-refund",
    "support-refund",
    now - 4 * DAY,
    now - 1 * DAY,
  );

  const workflows = [clientSales, supportRefund, sales, study, email, essay];

  const runs: Run[] = [
    simulate(clientSales, agents, integrations, now - 3 * HOUR, { id: "run-cs-1" }),
    simulate(supportRefund, agents, integrations, now - 5 * HOUR, { id: "run-sr-1" }),
    simulate(sales, agents, integrations, now - 20 * HOUR, { id: "run-sales-1" }),
    simulate(clientSales, agents, integrations, now - 26 * HOUR, {
      id: "run-cs-limit",
      turnLimit: 2,
    }),
    simulate(study, agents, integrations, now - 2 * DAY, { id: "run-study-1" }),
    simulate(email, agents, integrations, now - 2 * DAY - 3 * HOUR, { id: "run-email-1" }),
    simulate(essay, agents, integrations, now - 3 * DAY, { id: "run-essay-1", stoppedAfter: 4 }),
  ];
  // The limited run used a lower limit for that try only; record it as such.
  const limited = runs.find((run) => run.id === "run-cs-limit");
  if (limited) limited.turnLimit = 2;

  const tests: TestScenario[] = [
    {
      id: "test-cs-budget",
      workflowId: clientSales.id,
      name: "Laptop under budget",
      input: clientSales.sampleInput,
      createdAt: iso(now - 3 * DAY),
      checks: [
        { id: "c1", kind: "completes" },
        { id: "c2", kind: "within-turns", value: "6" },
        { id: "c3", kind: "output-includes", value: "Nova 14 Pro" },
        { id: "c4", kind: "uses-tool", value: "sheets" },
      ],
    },
    {
      id: "test-cs-fast",
      workflowId: clientSales.id,
      name: "Answers in two turns",
      input: "I need a light laptop for school under Rs 200,000.",
      createdAt: iso(now - 2 * DAY),
      checks: [
        { id: "c1", kind: "completes" },
        { id: "c2", kind: "within-turns", value: "2" },
      ],
    },
    {
      id: "test-sr-refund",
      workflowId: supportRefund.id,
      name: "Refund request is routed for approval",
      input: supportRefund.sampleInput,
      createdAt: iso(now - 2 * DAY),
      checks: [
        { id: "c1", kind: "completes" },
        { id: "c2", kind: "uses-tool", value: "shopify" },
        { id: "c3", kind: "output-includes", value: "No refund has been issued" },
      ],
    },
    {
      id: "test-sales-draft",
      workflowId: sales.id,
      name: "Report email is drafted",
      input: sales.sampleInput,
      createdAt: iso(now - 1 * DAY),
      checks: [
        { id: "c1", kind: "completes" },
        { id: "c2", kind: "uses-tool", value: "gmail" },
      ],
    },
  ];

  const testRuns: Run[] = [];
  const testResults: TestResult[] = tests.map((test, index) => {
    const workflow = workflows.find((item) => item.id === test.workflowId);
    if (!workflow) throw new Error("Missing workflow for test");
    const ranAt = now - (index + 1) * 2 * HOUR;
    const run = simulate(workflow, agents, integrations, ranAt, {
      id: `run-test-${test.id}`,
      input: test.input,
      trigger: "test",
      testName: test.name,
    });
    testRuns.push(run);
    const checks = evaluateChecks(run, test.checks, integrations);
    return {
      id: `result-${test.id}`,
      scenarioId: test.id,
      workflowId: test.workflowId,
      runId: run.id,
      ranAt: iso(ranAt),
      passed: checks.every((check) => check.passed),
      checks,
    };
  });

  return {
    version: 4,
    session: null,
    accounts: [],
    workflows,
    agents,
    integrations,
    runs: [...runs, ...testRuns].sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    tests,
    testResults,
  };
}
