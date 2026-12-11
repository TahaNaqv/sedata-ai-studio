import type {
  Agent,
  Integration,
  NodeRunStatus,
  Run,
  RunActor,
  RunEvent,
  RunFailure,
  RunStatus,
  WorkflowEdge,
  WorkflowNode,
  WorkflowSettings,
} from "@/domain/types";

/**
 * Simulated execution engine.
 *
 * `planRun` is pure: given a workflow and its context it returns the exact sequence of steps a
 * run will go through. The UI plays the steps back with timing (live run) or all at once
 * (saved tests, seed data). A real backend would stream the same events instead.
 *
 * Rules that mirror the proposal's message hub:
 * - Work follows the workflow's connections, starting at the Input step.
 * - Every handoff into an agent passes through the Message hub and counts as one turn.
 * - When the turn limit is reached the run stops with a clear, non-success status.
 * - A run only "completes" when it reaches an Output step.
 */

export interface RunScript {
  agentLines: string[];
  toolResults: Record<string, string>;
  decision?: { pick: number; text: string };
  output: (input: string) => string;
}

export interface SimulationInput {
  workflow: {
    id: string;
    name: string;
    nodes: WorkflowNode[];
    edges: WorkflowEdge[];
    settings: WorkflowSettings;
  };
  agents: Agent[];
  integrations: Integration[];
  input: string;
  script: RunScript;
  fallbackLines: string[];
  simulateFailure?: boolean;
  turnLimit?: number;
}

export type PlannedEvent = Omit<RunEvent, "id" | "at">;

export interface PlannedStep {
  /** How long the step takes when played live, in milliseconds. */
  delayMs: number;
  events: PlannedEvent[];
  /** Full snapshot of every step's status after this step. */
  nodeStates: Record<string, NodeRunStatus>;
  /** Connection currently carrying work (animated on the canvas). */
  activeEdgeId: string | null;
  /** Connections already used. */
  doneEdgeIds: string[];
  turn: number;
}

export interface RunPlan {
  steps: PlannedStep[];
  status: RunStatus;
  turnsUsed: number;
  turnLimit: number;
  output?: string;
  failure?: RunFailure;
}

const HUB: RunActor = { name: "Message hub", kind: "hub" };
const USER: RunActor = { name: "You", kind: "user" };
const MAX_STEPS = 60;

function fill(line: string, input: string) {
  const trimmed = input.trim().replace(/\s+/g, " ");
  const short = trimmed.length > 90 ? `${trimmed.slice(0, 87)}…` : trimmed;
  return line.replaceAll("{input}", short);
}

export function planRun(context: SimulationInput): RunPlan {
  const { workflow, agents, integrations, input, script } = context;
  const turnLimit = Math.max(1, context.turnLimit ?? workflow.settings.turnLimit);
  const nodesById = new Map(workflow.nodes.map((node) => [node.id, node]));
  const states: Record<string, NodeRunStatus> = Object.fromEntries(
    workflow.nodes.map((node) => [node.id, "waiting" as NodeRunStatus]),
  );
  const steps: PlannedStep[] = [];
  const doneEdges: string[] = [];
  const edgeUses = new Map<string, number>();
  const visited = new Set<string>();
  const agentNodeCount = workflow.nodes.filter((node) => node.kind === "agent").length;
  const hasToolNodes = workflow.nodes.some((node) => node.kind === "tool");
  let turn = 0;
  let agentTurnIndex = 0;
  let agentsSeen = 0;
  let lastActor: RunActor = USER;

  const push = (delayMs: number, events: PlannedEvent[], activeEdgeId: string | null = null) => {
    steps.push({
      delayMs,
      events,
      nodeStates: { ...states },
      activeEdgeId,
      doneEdgeIds: [...doneEdges],
      turn,
    });
  };

  const finish = (
    status: RunStatus,
    extra: { output?: string; failure?: RunFailure } = {},
  ): RunPlan => {
    if (status === "completed") {
      for (const node of workflow.nodes) {
        if (states[node.id] === "waiting") states[node.id] = "skipped";
      }
      if (steps.length) {
        const last = steps[steps.length - 1];
        if (last) last.nodeStates = { ...states };
      }
    }
    return {
      steps,
      status,
      turnsUsed: Math.min(turn, turnLimit),
      turnLimit,
      ...(extra.output !== undefined ? { output: extra.output } : {}),
      ...(extra.failure ? { failure: extra.failure } : {}),
    };
  };

  const fail = (node: WorkflowNode | undefined, actor: RunActor, failure: RunFailure): RunPlan => {
    if (node) states[node.id] = "failed";
    push(400, [
      {
        turn,
        kind: "error",
        from: actor,
        text: failure.detail,
        ...(node ? { nodeId: node.id } : {}),
      },
    ]);
    return finish("failed", { failure: { ...failure, ...(node ? { nodeId: node.id } : {}) } });
  };

  const start = [...workflow.nodes]
    .filter((node) => node.kind === "input")
    .sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y)[0];

  push(250, [
    {
      turn: 0,
      kind: "system",
      from: HUB,
      text: `Run started. The message hub will stop the run after ${turnLimit} agent turns.`,
    },
  ]);

  if (!start) {
    return fail(undefined, HUB, {
      title: "There’s no Input step",
      detail: "This workflow has no Input step, so there is nowhere for the work to start.",
      fix: "Open Build, add an Input step and connect it to your first agent.",
    });
  }

  states[start.id] = "completed";
  visited.add(start.id);
  push(450, [
    {
      turn: 0,
      kind: "input",
      from: USER,
      to: { name: start.title, kind: "system", nodeId: start.id },
      text: input.trim(),
      nodeId: start.id,
    },
  ]);

  let current: WorkflowNode = start;
  let pendingDecision: number | null = null;

  for (let guard = 0; guard < MAX_STEPS; guard += 1) {
    const outs = workflow.edges.filter(
      (edge) => edge.source === current.id && nodesById.has(edge.target),
    );
    if (outs.length === 0) {
      return fail(current, HUB, {
        title: "The workflow stopped at a dead end",
        detail: `“${current.title}” isn’t connected to a next step, so the work couldn’t reach an Output step.`,
        fix: "Open Build and connect this step to the next one, or to an Output step.",
      });
    }

    let edge: WorkflowEdge | undefined;
    if (pendingDecision !== null && outs.length > 1) {
      edge = outs[Math.min(pendingDecision, outs.length - 1)];
    } else {
      edge =
        outs.find((candidate) => !visited.has(candidate.target)) ??
        [...outs].sort((a, b) => (edgeUses.get(a.id) ?? 0) - (edgeUses.get(b.id) ?? 0))[0];
    }
    pendingDecision = null;
    if (!edge) break;
    const next = nodesById.get(edge.target);
    if (!next) break;
    edgeUses.set(edge.id, (edgeUses.get(edge.id) ?? 0) + 1);

    // Agent turns are counted by the hub before the agent starts work.
    if (next.kind === "agent" && turn + 1 > turnLimit) {
      push(500, [
        {
          turn,
          kind: "system",
          from: HUB,
          text: `Turn limit reached (${turnLimit} of ${turnLimit}). The hub stopped the run before “${next.title}” could start again.`,
          nodeId: next.id,
        },
      ]);
      return finish("turn-limit", {
        failure: {
          nodeId: next.id,
          title: "Turn limit reached",
          detail: `The agents used all ${turnLimit} turns before reaching an Output step, so the run was stopped. It is not marked as successful.`,
          fix: "Raise the turn limit in the Run settings, or check for steps that keep sending work back and forth.",
        },
      });
    }

    states[next.id] = "running";
    const handoff: PlannedEvent[] = [];
    if (next.kind === "agent") {
      turn += 1;
      const agent = agents.find((item) => item.id === next.agentId);
      handoff.push({
        turn,
        kind: "handoff",
        from: lastActor,
        to: {
          name: agent?.name ?? next.title,
          kind: "agent",
          nodeId: next.id,
          ...(agent ? { color: agent.color } : {}),
        },
        text: `Passed the work to ${agent?.name ?? next.title}.`,
        nodeId: next.id,
      });
    }
    push(next.kind === "agent" ? 350 : 200, handoff, edge.id);
    doneEdges.push(edge.id);
    visited.add(next.id);

    if (next.kind === "agent") {
      agentsSeen += 1;
      const agent = agents.find((item) => item.id === next.agentId);
      const actor: RunActor = {
        name: agent?.name ?? next.title,
        kind: "agent",
        nodeId: next.id,
        ...(agent ? { color: agent.color } : {}),
      };
      if (!agent) {
        return fail(next, HUB, {
          title: "No agent is assigned",
          detail: `“${next.title}” doesn’t have an agent assigned, so nobody could do this step.`,
          fix: "Open Build, select the step and choose an agent from the library.",
        });
      }
      if (!agent.active) {
        return fail(next, actor, {
          title: `${agent.name} is paused`,
          detail: `${agent.name} is paused in the Agent library, so it couldn’t take its turn.`,
          fix: `Open the Agent library, turn ${agent.name} back on, then run again.`,
          link: { label: "Open Agent library", to: "/agents" },
        });
      }
      const failHere =
        context.simulateFailure &&
        !hasToolNodes &&
        agentsSeen === Math.min(2, Math.max(1, agentNodeCount));
      if (failHere) {
        return fail(next, actor, {
          title: `${agent.name} couldn’t finish`,
          detail: `${agent.name} couldn’t finish: the model didn’t respond in time. (This failure was simulated on purpose.)`,
          fix: "Turn off “Simulate a failure” and run again.",
        });
      }
      const line =
        script.agentLines[agentTurnIndex] ??
        context.fallbackLines[agentTurnIndex % Math.max(1, context.fallbackLines.length)] ??
        "I finished my part and passed it on.";
      agentTurnIndex += 1;
      states[next.id] = "completed";
      push(1100, [
        { turn, kind: "message", from: actor, text: fill(line, input), nodeId: next.id },
      ]);
      lastActor = actor;
    } else if (next.kind === "tool") {
      const integration = integrations.find((item) => item.id === next.integrationId);
      if (!integration) {
        return fail(next, HUB, {
          title: "No app is chosen",
          detail: `“${next.title}” doesn’t have an app selected, so the step couldn’t run.`,
          fix: "Open Build, select the step and choose an app and action.",
        });
      }
      const toolActor: RunActor = { name: integration.name, kind: "tool", nodeId: next.id };
      const action = next.action ?? integration.actions[0] ?? "Use the app";
      push(600, [
        {
          turn,
          kind: "tool-call",
          from: lastActor.kind === "user" ? HUB : lastActor,
          to: toolActor,
          text: `${action} — ${integration.name}`,
          nodeId: next.id,
        },
      ]);
      if (!integration.connected) {
        return fail(next, toolActor, {
          title: `${integration.name} isn’t connected`,
          detail: `The “${next.title}” step couldn’t connect: ${integration.name} isn’t connected yet. Connect it in Integrations and try again.`,
          fix: `Open Integrations, connect ${integration.name}, then run the workflow again.`,
          link: { label: "Open Integrations", to: "/integrations" },
        });
      }
      if (context.simulateFailure) {
        return fail(next, toolActor, {
          title: `${integration.name} didn’t respond`,
          detail: `The “${next.title}” step couldn’t connect: ${integration.name} didn’t respond in time. (This failure was simulated on purpose.)`,
          fix: "Turn off “Simulate a failure” and run again. Your workflow hasn’t changed.",
        });
      }
      states[next.id] = "completed";
      push(800, [
        {
          turn,
          kind: "tool-result",
          from: toolActor,
          text: script.toolResults[integration.id] ?? `${action} finished using sample data.`,
          nodeId: next.id,
        },
      ]);
    } else if (next.kind === "condition") {
      const nextOuts = workflow.edges.filter((item) => item.source === next.id);
      const pick = Math.min(script.decision?.pick ?? 0, Math.max(0, nextOuts.length - 1));
      const target = nodesById.get(nextOuts[pick]?.target ?? "");
      const text =
        nextOuts.length > 1 && script.decision
          ? script.decision.text
          : `Checked “${next.rule || next.title}”. Routing to “${target?.title ?? "the next step"}”.`;
      pendingDecision = pick;
      states[next.id] = "completed";
      push(700, [{ turn, kind: "decision", from: HUB, text, nodeId: next.id }]);
    } else if (next.kind === "output") {
      states[next.id] = "completed";
      push(500, [
        {
          turn,
          kind: "output",
          from: HUB,
          to: { name: next.title, kind: "system", nodeId: next.id },
          text: `The final result is ready in “${next.title}”.`,
          nodeId: next.id,
        },
      ]);
      return finish("completed", { output: script.output(input) });
    } else if (next.kind === "input") {
      states[next.id] = "completed";
    }
    current = next;
  }

  return fail(current, HUB, {
    title: "The run kept looping",
    detail: "The work kept going around the same steps without reaching an Output step.",
    fix: "Check the connections in Build so the work can reach an Output step.",
  });
}

/** Turn a played (or instantly evaluated) plan into a stored run record. */
export function materializeRun(
  plan: RunPlan,
  meta: {
    id: string;
    workflowId: string;
    workflowName: string;
    input: string;
    trigger: Run["trigger"];
    testName?: string;
    startedAt: number;
  },
  playback?: { stepTimes: number[]; stoppedAfter?: number; endedAt: number },
): Run {
  const lastIndex =
    playback?.stoppedAfter !== undefined ? playback.stoppedAfter : plan.steps.length - 1;
  const used = plan.steps.slice(0, lastIndex + 1);
  let clock = meta.startedAt;
  const events: RunEvent[] = [];
  used.forEach((step, index) => {
    clock = playback?.stepTimes[index] ?? clock + step.delayMs;
    step.events.forEach((event, eventIndex) => {
      events.push({
        ...event,
        id: `${meta.id}-e${index}-${eventIndex}`,
        at: new Date(clock).toISOString(),
      });
    });
  });
  const stopped = playback?.stoppedAfter !== undefined;
  const lastStep = used[used.length - 1];
  const nodeStates: Record<string, NodeRunStatus> = { ...(lastStep?.nodeStates ?? {}) };
  if (stopped) {
    for (const [id, state] of Object.entries(nodeStates)) {
      if (state === "running") nodeStates[id] = "stopped";
    }
    events.push({
      id: `${meta.id}-stopped`,
      at: new Date(playback?.endedAt ?? clock).toISOString(),
      turn: lastStep?.turn ?? 0,
      kind: "system",
      from: { name: "You", kind: "user" },
      text: "You stopped the run. Steps that hadn’t finished were not completed.",
    });
  }
  const endedAt = playback?.endedAt ?? clock;
  const status: RunStatus = stopped ? "stopped" : plan.status;
  return {
    id: meta.id,
    workflowId: meta.workflowId,
    workflowName: meta.workflowName,
    trigger: meta.trigger,
    ...(meta.testName ? { testName: meta.testName } : {}),
    input: meta.input,
    status,
    startedAt: new Date(meta.startedAt).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    durationMs: Math.max(0, endedAt - meta.startedAt),
    turnsUsed: lastStep?.turn ?? 0,
    turnLimit: plan.turnLimit,
    events,
    nodeStates,
    ...(!stopped && plan.output !== undefined ? { output: plan.output } : {}),
    ...(stopped
      ? {
          failure: {
            title: "Stopped by you",
            detail: "You stopped this run before it finished. The result is incomplete.",
            fix: "Run the workflow again when you’re ready.",
          },
        }
      : plan.failure
        ? { failure: plan.failure }
        : {}),
  };
}
