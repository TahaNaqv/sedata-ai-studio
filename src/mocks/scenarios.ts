import { autoLayout } from "@/domain/graph";
import type { ScenarioKey, Template, WorkflowEdge, WorkflowNode } from "@/domain/types";

/**
 * Scripted sample content for simulated runs. Each scenario is a believable, repeatable story so
 * a live demo never surprises the presenter. `{input}` is replaced with the run input.
 */
export interface ScenarioScript {
  /** Text for each agent turn, in order. Falls back to generic lines when it runs out. */
  agentLines: string[];
  /** Result text for tool calls, by integration id. */
  toolResults: Record<string, string>;
  /** For Condition steps with several paths: which path to take and why. */
  decision?: { pick: number; text: string };
  output: (input: string) => string;
}

const genericLines = [
  "I read your request and pulled out the key details: “{input}”. Passing a short brief to the next step.",
  "I used that brief to prepare a first draft and checked it against your request.",
  "I reviewed the draft for clarity and tidied the wording so it’s ready for you.",
];

export const scenarioScripts: Record<ScenarioKey, ScenarioScript> = {
  study: {
    agentLines: [
      "I read the notes and found four main ideas: the cell membrane, mitochondria, ribosomes and cell signalling. I wrote a one-page summary with a short definition for each key term.",
      "Using the summary, I wrote 10 practice questions — 6 recall and 4 understanding — and added an answer key so you can check yourself.",
    ],
    toolResults: {
      docs: "Created “Study pack — Cell biology” in Google Docs (sample document).",
    },
    output: () =>
      [
        "## Summary",
        "",
        "Cells are the basic units of life. Each part of a cell has a job, and those jobs work together to keep the cell healthy.",
        "",
        "- **Cell membrane** — controls what enters and leaves the cell.",
        "- **Mitochondria** — turn food into usable energy.",
        "- **Ribosomes** — build proteins from instructions in RNA.",
        "- **Cell signalling** — lets cells respond to messages from other cells.",
        "",
        "## Practice quiz",
        "",
        "1. What is the main job of the cell membrane?",
        "2. Why are mitochondria called the cell’s power source?",
        "3. Where are proteins built in the cell?",
        "4. What would happen if a cell couldn’t receive signals?",
        "5. How do the membrane and signalling work together?",
        "",
        "*5 more questions and the answer key are in your Google Docs study pack.*",
      ].join("\n"),
  },
  essay: {
    agentLines: [
      "I checked the essay against the 4 rubric points. Argument: 3/4, Evidence: 2/4, Structure: 4/4, Language: 3/4. The evidence section relies on one source.",
      "I wrote feedback that starts with the strong structure, then gives two next steps: add a second source, and link each quote back to the main argument.",
    ],
    toolResults: {},
    output: () =>
      [
        "## Feedback for the student",
        "",
        "**Overall: 12 / 16 — a well-organised essay with a clear argument.**",
        "",
        "Your structure is excellent: each paragraph has one clear point and the conclusion ties them together.",
        "",
        "### Two next steps",
        "",
        "1. **Add a second source** to the evidence section so your argument doesn’t rest on one study.",
        "2. **Link each quote back to your argument** with a sentence explaining why it matters.",
        "",
        "| Rubric point | Score |",
        "| --- | --- |",
        "| Argument | 3 / 4 |",
        "| Evidence | 2 / 4 |",
        "| Structure | 4 / 4 |",
        "| Language | 3 / 4 |",
      ].join("\n"),
  },
  email: {
    agentLines: [
      "This message is about a damaged order (#1042) and the customer needs it before Friday. Topic: delivery problem. Urgency: high.",
      "I drafted a reply that apologises, confirms a replacement is being arranged and promises an update by tomorrow at noon.",
    ],
    toolResults: {
      slack:
        "Posted to #support-team: “Urgent: damaged order #1042, needed by Friday.” (sample post)",
      gmail: "Saved the reply as a draft in Gmail (sample draft). Nothing was sent.",
    },
    decision: {
      pick: 1,
      text: "The message mentions a damaged order and a deadline, so it’s marked urgent. Routing to “Alert the team” first.",
    },
    output: () =>
      [
        "## Reply draft — ready for your review",
        "",
        "**Subject:** Your order #1042 — we’re on it",
        "",
        "Hi Sam,",
        "",
        "I’m really sorry your order arrived damaged. We’re arranging a replacement now so it reaches you before Friday, and I’ll send you a tracking link by **tomorrow at noon**.",
        "",
        "Thanks for your patience,",
        "The Support Team",
        "",
        "*Your team was alerted in Slack. This reply was saved as a draft and has not been sent.*",
      ].join("\n"),
  },
  sales: {
    agentLines: [
      "Sales were Rs 1,350,000 this week, up 12% on last week. The biggest gain came from the Lahore branch (+21%). Returns stayed flat at 2%. I wrote a short email with the headline first.",
    ],
    toolResults: {
      sheets: "Read 42 rows from “Weekly sales 2026” (sample sheet).",
      gmail: "Saved the report email as a draft in Gmail (sample draft).",
    },
    output: () =>
      [
        "## Weekly sales report",
        "",
        "**Subject:** Sales up 12% this week",
        "",
        "Hi team,",
        "",
        "We closed **Rs 1,350,000** in sales this week — **up 12%** on last week.",
        "",
        "- **Lahore branch** led the way, up 21%.",
        "- **Returns** stayed flat at 2%.",
        "- **Top product:** the Everyday Backpack (138 sold).",
        "",
        "Full numbers are in the Weekly sales sheet.",
      ].join("\n"),
  },
  "client-sales": {
    agentLines: [
      "Here’s what the customer needs: a laptop for design work, budget under Rs 250,000, at least 16 GB of memory and a good screen. Handing this to the Salesman Agent.",
      "I’ll check the product catalog for laptops under Rs 250,000 with 16 GB of memory or more.",
      "I compared the options against the budget and must-haves. The Nova 14 Pro fits best: Rs 239,000, 16 GB memory and a colour-accurate screen. The Aero 15 is over budget, so I left it out.",
    ],
    toolResults: {
      sheets:
        "Found 3 matching rows in “Product catalog” (sample sheet): Nova 14 Pro — Rs 239,000, Swift Air 13 — Rs 219,000, Aero 15 — Rs 299,000.",
    },
    output: () =>
      [
        "## Recommended laptop",
        "",
        "**Nova 14 Pro — Rs 239,000**",
        "",
        "- 16 GB memory, 512 GB storage",
        "- Colour-accurate 14” screen, good for design work",
        "- Rs 11,000 under the Rs 250,000 budget",
        "",
        "### Also considered",
        "",
        "- **Swift Air 13 — Rs 219,000**: cheaper, but the screen is less colour-accurate.",
        "- **Aero 15 — Rs 299,000**: left out because it’s over budget.",
        "",
        "*Prices come from the sample catalog. No purchase has been made.*",
      ].join("\n"),
  },
  "support-refund": {
    agentLines: [
      "The customer is asking about order #2087 and wants a refund because the item arrived late. I’ll look up the order details.",
      "Order #2087 was delivered 6 days late and is within the 30-day return window, so it qualifies for a refund. I drafted a reply for a team member to approve.",
    ],
    toolResults: {
      shopify:
        "Order #2087: Cotton Bedsheet Set, Rs 4,500, delivered 6 days late, within the return window (sample order).",
    },
    decision: {
      pick: 0,
      text: "The customer asks for their money back, so this is a refund request. Routing to the Refund Agent.",
    },
    output: () =>
      [
        "## Reply for review",
        "",
        "Hi Jordan,",
        "",
        "Thanks for letting us know, and I’m sorry your Cotton Bedsheet Set (order #2087) arrived late. Your order qualifies for a full refund of **Rs 4,500**.",
        "",
        "Once a team member approves it, you’ll see the refund within 5 business days.",
        "",
        "> **Needs approval:** No refund has been issued. A team member must approve this action.",
      ].join("\n"),
  },
  generic: {
    agentLines: genericLines,
    toolResults: {},
    output: (input) =>
      [
        "## Draft result",
        "",
        `Here’s a first draft based on your request: “${input.trim()}”.`,
        "",
        "- The task was broken into clear steps.",
        "- Each helper completed its part and passed it on.",
        "- The result is ready for you to review and edit.",
        "",
        "*Sample result for this demo. No AI service was called.*",
      ].join("\n"),
  },
};

export function fillLine(line: string, input: string) {
  const trimmed = input.trim().replace(/\s+/g, " ");
  const short = trimmed.length > 90 ? `${trimmed.slice(0, 87)}…` : trimmed;
  return line.replaceAll("{input}", short);
}

export const genericAgentLines = genericLines;

type NodeSpec = Omit<WorkflowNode, "position">;

function graph(nodes: NodeSpec[], edges: Array<[string, string, string?]>) {
  const fullEdges: WorkflowEdge[] = edges.map(([source, target, label], index) => ({
    id: `e${index + 1}-${source}-${target}`,
    source,
    target,
    ...(label ? { label } : {}),
  }));
  const laidOut = autoLayout(
    nodes.map((node) => ({ ...node, position: { x: 0, y: 0 } })),
    fullEdges,
  );
  return { nodes: laidOut, edges: fullEdges };
}

const studyGraph = graph(
  [
    {
      id: "input",
      kind: "input",
      title: "Lecture notes",
      description: "Paste or upload your class notes",
    },
    {
      id: "summary",
      kind: "agent",
      title: "Write the summary",
      description: "Finds the main ideas and explains key terms",
      agentId: "study-guide-writer",
    },
    {
      id: "quiz",
      kind: "agent",
      title: "Make the quiz",
      description: "Writes 10 practice questions with answers",
      agentId: "quiz-maker",
    },
    {
      id: "save",
      kind: "tool",
      title: "Save to Google Docs",
      description: "Creates a study pack document",
      integrationId: "docs",
      action: "Create a document",
    },
    {
      id: "output",
      kind: "output",
      title: "Study pack",
      description: "Summary and quiz, ready to revise",
    },
  ],
  [
    ["input", "summary"],
    ["summary", "quiz"],
    ["quiz", "save"],
    ["save", "output"],
  ],
);

const essayGraph = graph(
  [
    { id: "input", kind: "input", title: "Essay and rubric", description: "The essay to review" },
    {
      id: "review",
      kind: "agent",
      title: "Check against the rubric",
      description: "Scores each rubric point fairly",
      agentId: "rubric-reviewer",
    },
    {
      id: "feedback",
      kind: "agent",
      title: "Write the feedback",
      description: "A strength and two next steps",
      agentId: "feedback-writer",
    },
    {
      id: "output",
      kind: "output",
      title: "Feedback notes",
      description: "Ready to share with the student",
    },
  ],
  [
    ["input", "review"],
    ["review", "feedback"],
    ["feedback", "output"],
  ],
);

const emailGraph = graph(
  [
    {
      id: "input",
      kind: "input",
      title: "Customer email",
      description: "The message to sort and answer",
    },
    {
      id: "sort",
      kind: "agent",
      title: "Sort the message",
      description: "Finds the topic and how urgent it is",
      agentId: "inbox-sorter",
    },
    {
      id: "urgent",
      kind: "condition",
      title: "Is it urgent?",
      description: "Urgent messages alert the team first",
      rule: "The message mentions a deadline or a broken order",
    },
    {
      id: "alert",
      kind: "tool",
      title: "Alert the team",
      description: "Posts a short note in Slack",
      integrationId: "slack",
      action: "Post a message",
    },
    {
      id: "reply",
      kind: "agent",
      title: "Draft a reply",
      description: "A friendly, accurate response",
      agentId: "reply-writer",
    },
    {
      id: "output",
      kind: "output",
      title: "Reply draft",
      description: "For you to review and send",
    },
  ],
  [
    ["input", "sort"],
    ["sort", "urgent"],
    ["urgent", "reply", "Not urgent"],
    ["urgent", "alert", "Urgent"],
    ["alert", "reply"],
    ["reply", "output"],
  ],
);

const salesGraph = graph(
  [
    { id: "input", kind: "input", title: "Report week", description: "The week to report on" },
    {
      id: "read",
      kind: "tool",
      title: "Read the sales sheet",
      description: "Collects this week’s numbers",
      integrationId: "sheets",
      action: "Read rows",
    },
    {
      id: "write",
      kind: "agent",
      title: "Write the report",
      description: "Turns the numbers into a short update",
      agentId: "report-writer",
    },
    {
      id: "draft",
      kind: "tool",
      title: "Save the email draft",
      description: "Saves the report in Gmail as a draft",
      integrationId: "gmail",
      action: "Create a draft",
    },
    {
      id: "output",
      kind: "output",
      title: "Report email",
      description: "Ready to review and send",
    },
  ],
  [
    ["input", "read"],
    ["read", "write"],
    ["write", "draft"],
    ["draft", "output"],
  ],
);

const clientSalesGraph = graph(
  [
    {
      id: "input",
      kind: "input",
      title: "Budget and needs",
      description: "What the customer is looking for",
    },
    {
      id: "client",
      kind: "agent",
      title: "Client Agent",
      description: "Holds the budget and must-haves",
      agentId: "client-agent",
    },
    {
      id: "salesman",
      kind: "agent",
      title: "Salesman Agent",
      description: "Finds products that fit",
      agentId: "salesman-agent",
    },
    {
      id: "catalog",
      kind: "tool",
      title: "Search the catalog",
      description: "Reads the product sheet (read-only)",
      integrationId: "sheets",
      action: "Read rows",
    },
    {
      id: "output",
      kind: "output",
      title: "Product shortlist",
      description: "The best match and why",
    },
  ],
  [
    ["input", "client"],
    ["client", "salesman", "Requirements"],
    ["salesman", "catalog"],
    ["catalog", "client", "Options"],
    ["client", "output", "Decision"],
  ],
);

const supportRefundGraph = graph(
  [
    {
      id: "input",
      kind: "input",
      title: "Customer request",
      description: "A question about an order",
    },
    {
      id: "support",
      kind: "agent",
      title: "Support Agent",
      description: "Understands the issue",
      agentId: "support-agent",
    },
    {
      id: "lookup",
      kind: "tool",
      title: "Look up the order",
      description: "Reads order details (read-only)",
      integrationId: "shopify",
      action: "Look up an order",
    },
    {
      id: "refund-check",
      kind: "condition",
      title: "Is it a refund request?",
      description: "Refunds go to the Refund Agent",
      rule: "The customer asks for their money back",
    },
    {
      id: "refund",
      kind: "agent",
      title: "Refund Agent",
      description: "Drafts a refund reply for approval",
      agentId: "refund-agent",
    },
    {
      id: "output",
      kind: "output",
      title: "Reply for review",
      description: "No refund is issued automatically",
    },
    {
      id: "update",
      kind: "output",
      title: "Order update",
      description: "A status reply for the customer",
    },
  ],
  [
    ["input", "support"],
    ["support", "lookup"],
    ["lookup", "refund-check"],
    ["refund-check", "refund", "Refund"],
    ["refund-check", "update", "Order question"],
    ["refund", "output"],
  ],
);

export const templates: Template[] = [
  {
    id: "tpl-study",
    name: "Lecture notes to study pack",
    description: "Turn class notes into a clear summary and a 10-question practice quiz.",
    audience: "Students",
    scenario: "study",
    prompt: "Turn my lecture notes into a summary and a 10-question quiz.",
    sampleInput:
      "Cell biology lecture: the cell membrane controls what enters and leaves; mitochondria make energy; ribosomes build proteins; cells signal to each other.",
    turnLimit: 6,
    ...studyGraph,
  },
  {
    id: "tpl-essay",
    name: "Essay feedback against a rubric",
    description: "Score an essay against each rubric point and write kind, useful feedback.",
    audience: "Teachers",
    scenario: "essay",
    prompt: "Grade essays against a rubric and write feedback.",
    sampleInput:
      "Essay: “Should cities ban cars from their centres?” Rubric: argument, evidence, structure, language (4 points each).",
    turnLimit: 6,
    ...essayGraph,
  },
  {
    id: "tpl-email",
    name: "Customer email helper",
    description: "Sort customer emails, alert the team about urgent ones and draft replies.",
    audience: "Small business",
    scenario: "email",
    prompt: "Read customer emails, sort them, and draft replies.",
    sampleInput:
      "Hi, my order #1042 arrived damaged and I need it before Friday for a gift. Can you help? — Sam",
    turnLimit: 6,
    ...emailGraph,
  },
  {
    id: "tpl-client-sales",
    name: "Client and Salesman",
    description:
      "Two agents work together: one holds the customer’s needs, one searches the catalog.",
    audience: "Small business",
    scenario: "client-sales",
    prompt: "Find a laptop for a customer that fits their budget, using our product catalog.",
    sampleInput:
      "Find a laptop for design work under Rs 250,000 with at least 16 GB of memory and a good screen.",
    turnLimit: 6,
    ...clientSalesGraph,
  },
  {
    id: "tpl-support-refund",
    name: "Support and Refund",
    description:
      "Look up an order, spot refund requests and draft a reply for a person to approve.",
    audience: "Small business",
    scenario: "support-refund",
    prompt: "Answer order questions and draft refund replies for approval.",
    sampleInput:
      "Hello, my order #2087 arrived almost a week late. I’d like my money back please. — Jordan",
    turnLimit: 6,
    ...supportRefundGraph,
  },
  {
    id: "tpl-sales",
    name: "Weekly sales report",
    description: "Collect this week’s sales numbers and write a short report email.",
    audience: "Office",
    scenario: "sales",
    prompt: "Collect weekly sales data and write a report email.",
    sampleInput: "Week of 30 November 2026",
    turnLimit: 4,
    ...salesGraph,
  },
];

export function templateForScenario(scenario: ScenarioKey) {
  return templates.find((template) => template.scenario === scenario);
}

/** Example prompts shown on the prompt screen and the dashboard empty state. */
export const examplePrompts = [
  { audience: "Students", prompt: "Turn my lecture notes into a summary and a 10-question quiz." },
  { audience: "Teachers", prompt: "Grade essays against a rubric and write feedback." },
  { audience: "Small business", prompt: "Read customer emails, sort them, and draft replies." },
  { audience: "Office", prompt: "Collect weekly sales data and write a report email." },
] as const;
