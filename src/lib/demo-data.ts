export type NodeKind = "input" | "agent" | "tool" | "condition" | "output";
export type WorkflowStatus = "Ready" | "Draft" | "Needs attention";
export type RunStatus = "Waiting" | "Running" | "Completed" | "Failed" | "Stopped";

export interface WorkflowNode {
  id: string;
  type: NodeKind;
  title: string;
  description: string;
  position: { x: number; y: number };
  agentId?: string;
  model?: string;
  instructions?: string;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
}

export interface WorkflowVersion {
  id: string;
  name: string;
  createdAt: string;
  note: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface WorkflowRecord {
  id: string;
  name: string;
  prompt: string;
  updatedAt: string;
  status: WorkflowStatus;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  versions: WorkflowVersion[];
}

export interface AgentRecord {
  id: string;
  name: string;
  role: string;
  description: string;
  instructions: string;
  model: string;
  tools: string[];
  color: "blue" | "coral" | "green" | "purple";
  active: boolean;
}

export interface RunStep {
  id: string;
  title: string;
  agentName: string;
  status: RunStatus;
  message: string;
  timestamp: string;
  error?: string;
  eventKind?: "agent" | "tool" | "handoff";
}

export interface RunRecord {
  id: string;
  workflowId: string;
  workflowName: string;
  startedAt: string;
  duration: string;
  status: Exclude<RunStatus, "Waiting" | "Running">;
  steps: RunStep[];
  output: string;
}

export interface TestRunRecord {
  id: string;
  scenarioId: string;
  scenarioName: string;
  startedAt: string;
  duration: string;
  status: "Passed" | "Failed";
  expected: string;
  actual: string;
}

export interface IntegrationRecord {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  initials: string;
  color: "blue" | "green" | "orange" | "purple" | "red";
}

export interface DemoState {
  workflows: WorkflowRecord[];
  agents: AgentRecord[];
  runs: RunRecord[];
  testRuns: TestRunRecord[];
  integrations: IntegrationRecord[];
}

const lectureNodes: WorkflowNode[] = [
  {
    id: "lecture-input",
    type: "input",
    title: "Lecture notes",
    description: "Your class notes start here",
    position: { x: 40, y: 145 },
  },
  {
    id: "lecture-summary",
    type: "agent",
    title: "Study Guide Writer",
    description: "Finds the main ideas",
    position: { x: 300, y: 145 },
    agentId: "study-guide-writer",
    model: "Claude 3.7 Sonnet",
  },
  {
    id: "lecture-quiz",
    type: "agent",
    title: "Quiz Maker",
    description: "Creates 10 practice questions",
    position: { x: 560, y: 145 },
    agentId: "quiz-maker",
    model: "GPT-4o mini",
  },
  {
    id: "lecture-output",
    type: "output",
    title: "Study pack",
    description: "Summary and quiz, ready to review",
    position: { x: 820, y: 145 },
  },
];

const lectureEdges: WorkflowEdge[] = [
  { id: "lecture-edge-1", source: "lecture-input", target: "lecture-summary" },
  { id: "lecture-edge-2", source: "lecture-summary", target: "lecture-quiz" },
  { id: "lecture-edge-3", source: "lecture-quiz", target: "lecture-output" },
];

const versionNodes: WorkflowNode[] = [
  ...lectureNodes.map((node) => ({ ...node, position: { ...node.position } })),
  {
    id: "lecture-check",
    type: "condition",
    title: "Check the difficulty",
    description: "Keep the quiz at the right level",
    position: { x: 560, y: 350 },
  },
];

function makeInitialState(): DemoState {
  return {
    workflows: [
      {
        id: "lecture-workflow",
        name: "Lecture notes to study pack",
        prompt: "Turn my lecture notes into a summary and a 10-question quiz.",
        updatedAt: "2026-09-18T14:32:00.000Z",
        status: "Ready",
        nodes: lectureNodes,
        edges: lectureEdges,
        versions: [
          {
            id: "lecture-v3",
            name: "Version 3 · Current",
            createdAt: "2026-09-18T14:32:00.000Z",
            note: "Added a quiz maker",
            nodes: lectureNodes,
            edges: lectureEdges,
          },
          {
            id: "lecture-v2",
            name: "Version 2",
            createdAt: "2026-09-16T11:10:00.000Z",
            note: "Added a final study pack",
            nodes: lectureNodes.slice(0, 3),
            edges: lectureEdges.slice(0, 2),
          },
          {
            id: "lecture-v1",
            name: "Version 1",
            createdAt: "2026-09-14T09:05:00.000Z",
            note: "First draft from your prompt",
            nodes: lectureNodes.slice(0, 2),
            edges: lectureEdges.slice(0, 1),
          },
        ],
      },
      {
        id: "sales-workflow",
        name: "Weekly sales report",
        prompt: "Collect weekly sales data and write a report email.",
        updatedAt: "2026-09-17T17:05:00.000Z",
        status: "Ready",
        nodes: [
          {
            id: "sales-input",
            type: "input",
            title: "Report week",
            description: "Choose the week to report on",
            position: { x: 40, y: 150 },
          },
          {
            id: "sales-sheet",
            type: "tool",
            title: "Read sales sheet",
            description: "Collects the latest weekly numbers",
            position: { x: 310, y: 150 },
          },
          {
            id: "sales-writer",
            type: "agent",
            title: "Report Writer",
            description: "Turns the numbers into a clear update",
            position: { x: 580, y: 150 },
            agentId: "report-writer",
            model: "Claude 3.7 Sonnet",
          },
          {
            id: "sales-output",
            type: "output",
            title: "Email draft",
            description: "A ready-to-review report email",
            position: { x: 850, y: 150 },
          },
        ],
        edges: [
          { id: "sales-edge-1", source: "sales-input", target: "sales-sheet" },
          { id: "sales-edge-2", source: "sales-sheet", target: "sales-writer" },
          { id: "sales-edge-3", source: "sales-writer", target: "sales-output" },
        ],
        versions: [],
      },
      {
        id: "email-workflow",
        name: "Customer email helper",
        prompt: "Read customer emails, sort them, and draft replies.",
        updatedAt: "2026-09-15T10:20:00.000Z",
        status: "Draft",
        nodes: [
          {
            id: "email-input",
            type: "input",
            title: "Customer email",
            description: "Paste a message to get started",
            position: { x: 40, y: 150 },
          },
          {
            id: "email-sort",
            type: "agent",
            title: "Inbox Sorter",
            description: "Finds the topic and urgency",
            position: { x: 320, y: 150 },
            agentId: "inbox-sorter",
            model: "GPT-4o mini",
          },
          {
            id: "email-condition",
            type: "condition",
            title: "Choose a reply path",
            description: "Routes urgent messages first",
            position: { x: 600, y: 150 },
          },
          {
            id: "email-output",
            type: "output",
            title: "Reply draft",
            description: "A friendly response for your review",
            position: { x: 880, y: 150 },
          },
        ],
        edges: [
          { id: "email-edge-1", source: "email-input", target: "email-sort" },
          { id: "email-edge-2", source: "email-sort", target: "email-condition" },
          { id: "email-edge-3", source: "email-condition", target: "email-output" },
        ],
        versions: [],
      },
    ],
    agents: [
      {
        id: "study-guide-writer",
        name: "Study Guide Writer",
        role: "Learning assistant",
        description: "Turns class notes into clear, memorable summaries.",
        instructions: "Use short sections, plain words, and keep key terms accurate.",
        model: "Claude 3.7 Sonnet",
        tools: ["Google Docs"],
        color: "blue",
        active: true,
      },
      {
        id: "quiz-maker",
        name: "Quiz Maker",
        role: "Practice coach",
        description: "Builds thoughtful questions that help ideas stick.",
        instructions: "Mix recall and understanding questions. Include an answer key.",
        model: "GPT-4o mini",
        tools: [],
        color: "coral",
        active: true,
      },
      {
        id: "report-writer",
        name: "Report Writer",
        role: "Business analyst",
        description: "Makes weekly numbers easy to understand and share.",
        instructions: "Highlight meaningful changes and keep the email concise.",
        model: "Claude 3.7 Sonnet",
        tools: ["Google Sheets", "Gmail"],
        color: "green",
        active: true,
      },
      {
        id: "inbox-sorter",
        name: "Inbox Sorter",
        role: "Customer care assistant",
        description: "Sorts messages by topic and flags anything urgent.",
        instructions: "Be careful with customer details. Never send replies automatically.",
        model: "GPT-4o mini",
        tools: ["Gmail"],
        color: "purple",
        active: true,
      },
      {
        id: "client-agent",
        name: "Client Agent",
        role: "Requirements guide",
        description: "Clarifies a shopper’s needs and checks that options fit the budget.",
        instructions: "Ask for the important constraints, compare the options, and explain the recommendation simply.",
        model: "Claude 3.7 Sonnet",
        tools: ["Google Sheets"],
        color: "blue",
        active: true,
      },
      {
        id: "salesman-agent",
        name: "Salesman Agent",
        role: "Product researcher",
        description: "Finds suitable products in a sample catalog and shares their details.",
        instructions: "Use only catalog facts. Do not invent prices or claim a purchase was made.",
        model: "GPT-4o mini",
        tools: ["Google Sheets"],
        color: "green",
        active: true,
      },
      {
        id: "support-agent",
        name: "Support Agent",
        role: "Order support",
        description: "Understands a customer’s issue and gathers the details needed to help.",
        instructions: "Be considerate, protect order details, and never perform a refund automatically.",
        model: "Claude 3.7 Sonnet",
        tools: ["Shopify"],
        color: "coral",
        active: true,
      },
      {
        id: "refund-agent",
        name: "Refund Agent",
        role: "Resolution drafter",
        description: "Checks sample order information and prepares a response for review.",
        instructions: "Explain the next step clearly. Draft actions for approval; do not issue refunds.",
        model: "GPT-4o mini",
        tools: ["Shopify"],
        color: "purple",
        active: true,
      },
    ],
    runs: [
      {
        id: "run-lecture-0918",
        workflowId: "lecture-workflow",
        workflowName: "Lecture notes to study pack",
        startedAt: "2026-09-18T14:40:00.000Z",
        duration: "8.4 sec",
        status: "Completed",
        steps: [
          {
            id: "step-lecture-1",
            title: "Read lecture notes",
            agentName: "Study Guide Writer",
            status: "Completed",
            message: "I found the main ideas and grouped them into four clear sections.",
            timestamp: "2:40:01 PM",
          },
          {
            id: "step-lecture-2",
            title: "Create practice questions",
            agentName: "Quiz Maker",
            status: "Completed",
            message: "I wrote 10 questions and added an answer key for self-checking.",
            timestamp: "2:40:05 PM",
          },
        ],
        output:
          "## A quick summary\n\nYour notes cover the foundations of cell biology: how cells use energy, build proteins, and communicate with one another. The most important idea is that each part of a cell has a job, and those jobs work together to keep the cell healthy.\n\n## 10-question quiz\n\n1. What is the main job of the cell membrane?\n2. How do mitochondria help a cell?\n3. What role do ribosomes play?\n4. Why do cells need energy?\n5. How does a cell respond to a signal?\n\n*5 more questions are ready in your full study pack.*",
      },
      {
        id: "run-sales-0917",
        workflowId: "sales-workflow",
        workflowName: "Weekly sales report",
        startedAt: "2026-09-17T17:05:00.000Z",
        duration: "6.1 sec",
        status: "Failed",
        steps: [
          {
            id: "step-sales-1",
            title: "Read weekly sales",
            agentName: "Google Sheets",
            status: "Completed",
            message: "I found the latest sales figures for the week.",
            timestamp: "5:05:01 PM",
          },
          {
            id: "step-sales-2",
            title: "Draft the report email",
            agentName: "Report Writer",
            status: "Failed",
            message: "The email draft is ready, but it could not be saved to Gmail.",
            timestamp: "5:05:06 PM",
            error: "Gmail isn't connected yet. Connect it in Integrations and try again.",
          },
        ],
        output: "Your report is ready to review, but it was not saved to Gmail.",
      },
    ],
    testRuns: [],
    integrations: [
      { id: "gmail", name: "Gmail", category: "Email", description: "Draft and organize email", connected: false, initials: "G", color: "red" },
      { id: "slack", name: "Slack", category: "Team chat", description: "Share updates with your team", connected: true, initials: "S", color: "purple" },
      { id: "sheets", name: "Google Sheets", category: "Spreadsheets", description: "Read and update spreadsheet data", connected: true, initials: "▦", color: "green" },
      { id: "notion", name: "Notion", category: "Workspace", description: "Find notes and create pages", connected: false, initials: "N", color: "blue" },
      { id: "docs", name: "Google Docs", category: "Documents", description: "Create and summarize documents", connected: false, initials: "D", color: "blue" },
      { id: "calendar", name: "Google Calendar", category: "Calendar", description: "Check schedules and plan ahead", connected: false, initials: "31", color: "orange" },
      { id: "shopify", name: "Shopify", category: "Store orders", description: "Review sample order details. No store actions are performed.", connected: false, initials: "S", color: "green" },
      { id: "web-search", name: "Web Search", category: "Research", description: "Simulate looking up public information for a workflow.", connected: true, initials: "⌕", color: "blue" },
    ],
  };
}

export const demoService = {
  async load(): Promise<DemoState> {
    await new Promise((resolve) => setTimeout(resolve, 180));
    if (typeof window === "undefined") return makeInitialState();
    try {
      const saved = window.localStorage.getItem("sedata-demo-state-v1");
      if (!saved) return makeInitialState();
      const parsed: unknown = JSON.parse(saved);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "workflows" in parsed && Array.isArray(parsed.workflows) &&
        "agents" in parsed && Array.isArray(parsed.agents) &&
        "runs" in parsed && Array.isArray(parsed.runs) &&
        "integrations" in parsed && Array.isArray(parsed.integrations)
      ) {
        const saved = parsed as DemoState;
        return {
          ...saved,
          agents: saved.agents.map((agent) => ({ ...agent, active: agent.active ?? true })),
          testRuns: Array.isArray(saved.testRuns) ? saved.testRuns : [],
        };
      }
    } catch {
      // An unreadable demo save should never stop the screen from opening.
    }
    return makeInitialState();
  },
  async save(state: DemoState): Promise<void> {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("sedata-demo-state-v1", JSON.stringify(state));
      } catch {
        // The active screen remains usable when browser storage is unavailable.
      }
    }
  },
  async reset(): Promise<DemoState> {
    const state = makeInitialState();
    await this.save(state);
    return state;
  },
};

export function newWorkflow(name: string, prompt = "", nodes: WorkflowNode[] = [], edges: WorkflowEdge[] = []): WorkflowRecord {
  return {
    id: `workflow-${Date.now().toString(36)}`,
    name,
    prompt,
    updatedAt: new Date().toISOString(),
    status: nodes.length > 0 ? "Ready" : "Draft",
    nodes,
    edges,
    versions: [],
  };
}

export function newAgent(input: Omit<AgentRecord, "id">): AgentRecord {
  return { ...input, id: `agent-${Date.now().toString(36)}` };
}

export function newTestRun(input: Omit<TestRunRecord, "id">): TestRunRecord {
  return { ...input, id: `test-run-${Date.now().toString(36)}` };
}

export function newRun(input: Omit<RunRecord, "id" | "startedAt"> & { startedAt?: string | undefined }): RunRecord {
  const { startedAt, ...record } = input;
  return { ...record, id: `run-${Date.now().toString(36)}`, startedAt: startedAt ?? new Date().toISOString() };
}

export const templateRecords: Array<{ id: string; name: string; description: string; category: string; nodes: WorkflowNode[]; edges: WorkflowEdge[] }> = [
  {
    id: "study-pack",
    name: "Study notes to quiz",
    description: "Turn class notes into a clear summary and practice questions.",
    category: "For students",
    nodes: lectureNodes,
    edges: lectureEdges,
  },
  {
    id: "essay-feedback",
    name: "Essay feedback helper",
    description: "Compare an essay with a rubric and write helpful feedback.",
    category: "For teachers",
    nodes: [
      { id: "essay-input", type: "input", title: "Student essay", description: "The writing to review", position: { x: 40, y: 150 } },
      { id: "essay-grade", type: "agent", title: "Rubric Reviewer", description: "Checks the work fairly", position: { x: 320, y: 150 }, agentId: "study-guide-writer", model: "Claude 3.7 Sonnet" },
      { id: "essay-feedback", type: "agent", title: "Feedback Writer", description: "Offers clear next steps", position: { x: 600, y: 150 }, agentId: "quiz-maker", model: "GPT-4o mini" },
      { id: "essay-output", type: "output", title: "Feedback notes", description: "A review for the teacher", position: { x: 880, y: 150 } },
    ],
    edges: [
      { id: "essay-edge-1", source: "essay-input", target: "essay-grade" },
      { id: "essay-edge-2", source: "essay-grade", target: "essay-feedback" },
      { id: "essay-edge-3", source: "essay-feedback", target: "essay-output" },
    ],
  },
  {
    id: "customer-emails",
    name: "Customer email helper",
    description: "Sort customer messages and prepare friendly reply drafts.",
    category: "For small business",
    nodes: [
      { id: "template-email-input", type: "input", title: "Customer email", description: "The message to review", position: { x: 40, y: 150 } },
      { id: "template-inbox", type: "agent", title: "Inbox Sorter", description: "Finds the topic and urgency", position: { x: 320, y: 150 }, agentId: "inbox-sorter", model: "GPT-4o mini" },
      { id: "template-reply", type: "agent", title: "Reply Writer", description: "Drafts a thoughtful reply", position: { x: 600, y: 150 }, agentId: "report-writer", model: "Claude 3.7 Sonnet" },
      { id: "template-email-output", type: "output", title: "Reply draft", description: "Ready for your review", position: { x: 880, y: 150 } },
    ],
    edges: [
      { id: "template-email-edge-1", source: "template-email-input", target: "template-inbox" },
      { id: "template-email-edge-2", source: "template-inbox", target: "template-reply" },
      { id: "template-email-edge-3", source: "template-reply", target: "template-email-output" },
    ],
  },
  {
    id: "client-sales",
    name: "Client and product finder",
    description: "Match a shopper’s budget and needs to options in a sample product catalog.",
    category: "For small business",
    nodes: [
      { id: "client-sales-input", type: "input", title: "Budget and needs", description: "What the shopper is looking for", position: { x: 40, y: 145 } },
      { id: "client-sales-client", type: "agent", title: "Client Agent", description: "Clarifies the requirements", position: { x: 310, y: 145 }, agentId: "client-agent", model: "Claude 3.7 Sonnet" },
      { id: "client-sales-tool", type: "tool", title: "Search product catalog", description: "Read-only sample Google Sheets lookup", position: { x: 580, y: 145 } },
      { id: "client-sales-sales", type: "agent", title: "Salesman Agent", description: "Finds matching products", position: { x: 850, y: 145 }, agentId: "salesman-agent", model: "GPT-4o mini" },
      { id: "client-sales-output", type: "output", title: "Product shortlist", description: "Options to review together", position: { x: 1120, y: 145 } },
    ],
    edges: [
      { id: "client-sales-edge-1", source: "client-sales-input", target: "client-sales-client" },
      { id: "client-sales-edge-2", source: "client-sales-client", target: "client-sales-tool" },
      { id: "client-sales-edge-3", source: "client-sales-tool", target: "client-sales-sales" },
      { id: "client-sales-edge-4", source: "client-sales-sales", target: "client-sales-output" },
    ],
  },
  {
    id: "support-refund",
    name: "Support and refund review",
    description: "Check sample order details and draft a refund response for human review.",
    category: "For small business",
    nodes: [
      { id: "support-refund-input", type: "input", title: "Customer request", description: "A question about an order", position: { x: 40, y: 145 } },
      { id: "support-refund-support", type: "agent", title: "Support Agent", description: "Understands the issue", position: { x: 320, y: 145 }, agentId: "support-agent", model: "Claude 3.7 Sonnet" },
      { id: "support-refund-shopify", type: "tool", title: "Look up Shopify order", description: "Read-only sample order lookup", position: { x: 600, y: 145 } },
      { id: "support-refund-agent", type: "agent", title: "Refund Agent", description: "Prepares a careful next step", position: { x: 880, y: 145 }, agentId: "refund-agent", model: "GPT-4o mini" },
      { id: "support-refund-output", type: "output", title: "Reply for review", description: "No refund is issued automatically", position: { x: 1160, y: 145 } },
    ],
    edges: [
      { id: "support-refund-edge-1", source: "support-refund-input", target: "support-refund-support" },
      { id: "support-refund-edge-2", source: "support-refund-support", target: "support-refund-shopify" },
      { id: "support-refund-edge-3", source: "support-refund-shopify", target: "support-refund-agent" },
      { id: "support-refund-edge-4", source: "support-refund-agent", target: "support-refund-output" },
    ],
  },
];

export function makeVersion(workflow: WorkflowRecord, note: string): WorkflowVersion {
  return {
    id: `version-${Date.now().toString(36)}`,
    name: `Version ${workflow.versions.length + 1}`,
    createdAt: new Date().toISOString(),
    note,
    nodes: workflow.nodes.map((node) => ({ ...node, position: { ...node.position } })),
    edges: workflow.edges.map((edge) => ({ ...edge })),
  };
}