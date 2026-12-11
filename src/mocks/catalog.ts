import type { Agent, Integration, ModelOption } from "@/domain/types";

/** Sample data only. Nothing here talks to a real model provider or app. */

export const DEMO_ACCOUNT = {
  name: "Alex Morgan",
  email: "demo@sedata.ai",
  password: "demo1234",
} as const;

export const models: ModelOption[] = [
  {
    id: "claude-sonnet",
    name: "Claude Sonnet",
    provider: "Anthropic",
    note: "Careful reasoning and clear writing",
  },
  { id: "claude-haiku", name: "Claude Haiku", provider: "Anthropic", note: "Fast and light" },
  { id: "gpt-mini", name: "GPT mini", provider: "OpenAI", note: "Quick everyday tasks" },
  {
    id: "gemini-flash",
    name: "Gemini Flash",
    provider: "Google",
    note: "Good with long documents",
  },
  {
    id: "llama-local",
    name: "Llama (local)",
    provider: "Runs on your computer",
    note: "Private and offline-friendly",
  },
];

export function modelName(modelId: string) {
  return models.find((model) => model.id === modelId)?.name ?? "Unknown model";
}

export function seedIntegrations(now: number): Integration[] {
  const connectedAt = new Date(now - 6 * 86_400_000).toISOString();
  return [
    {
      id: "gmail",
      name: "Gmail",
      category: "Email",
      brand: "gmail",
      description: "Read messages and save reply drafts for your review.",
      actions: ["Create a draft", "Read messages"],
      permissions: ["Read messages you choose", "Save drafts", "Never sends email on its own"],
      connected: false,
    },
    {
      id: "sheets",
      name: "Google Sheets",
      category: "Spreadsheets",
      brand: "sheets",
      description: "Read rows from a sheet, like a product catalog or weekly numbers.",
      actions: ["Read rows", "Add a row"],
      permissions: ["Read the sheets you pick", "Add rows when a step asks to"],
      connected: true,
      connectedAs: "demo@sedata.ai",
      connectedAt,
    },
    {
      id: "shopify",
      name: "Shopify",
      category: "Store orders",
      brand: "shopify",
      description: "Look up sample order details. No refunds or store changes are made.",
      actions: ["Look up an order"],
      permissions: ["Read order status and items", "No refunds, edits or cancellations"],
      connected: true,
      connectedAs: "sedata-demo-store",
      connectedAt,
    },
    {
      id: "slack",
      name: "Slack",
      category: "Team chat",
      brand: "slack",
      description: "Post a short alert to a team channel.",
      actions: ["Post a message"],
      permissions: ["Post to channels you choose"],
      connected: true,
      connectedAs: "#support-team",
      connectedAt,
    },
    {
      id: "docs",
      name: "Google Docs",
      category: "Documents",
      brand: "docs",
      description: "Create a document from a workflow’s result.",
      actions: ["Create a document"],
      permissions: ["Create new documents", "Can’t open your other files"],
      connected: true,
      connectedAs: "demo@sedata.ai",
      connectedAt,
    },
    {
      id: "notion",
      name: "Notion",
      category: "Workspace",
      brand: "notion",
      description: "Find notes and add new pages to a workspace.",
      actions: ["Create a page", "Search pages"],
      permissions: ["Read the pages you share", "Create new pages"],
      connected: false,
    },
    {
      id: "calendar",
      name: "Google Calendar",
      category: "Calendar",
      brand: "calendar",
      description: "Check free time and suggest meeting slots.",
      actions: ["Find free time"],
      permissions: ["See free and busy times", "Can’t create or change events"],
      connected: false,
    },
    {
      id: "search",
      name: "Web Search",
      category: "Research",
      brand: "search",
      description: "Look up public information to support a step.",
      actions: ["Search the web"],
      permissions: ["Public web results only"],
      connected: true,
      connectedAs: "Built in",
      connectedAt,
    },
  ];
}

export function seedAgents(now: number): Agent[] {
  const created = (days: number) => new Date(now - days * 86_400_000).toISOString();
  const agent = (
    id: string,
    data: Omit<Agent, "id" | "createdAt" | "updatedAt" | "active"> & { active?: boolean },
    days: number,
  ): Agent => ({ id, active: true, ...data, createdAt: created(days), updatedAt: created(days) });

  return [
    agent(
      "study-guide-writer",
      {
        name: "Study Guide Writer",
        role: "Learning assistant",
        description: "Turns class notes into short, clear summaries that are easy to revise.",
        instructions:
          "Use short sections and plain words. Keep key terms accurate and explain each one in a sentence.",
        modelId: "claude-sonnet",
        toolIds: ["docs"],
        color: "sky",
      },
      21,
    ),
    agent(
      "quiz-maker",
      {
        name: "Quiz Maker",
        role: "Practice coach",
        description: "Writes practice questions that help ideas stick, with an answer key.",
        instructions:
          "Mix recall and understanding questions. Always include an answer key at the end.",
        modelId: "gpt-mini",
        toolIds: [],
        color: "coral",
      },
      21,
    ),
    agent(
      "rubric-reviewer",
      {
        name: "Rubric Reviewer",
        role: "Fair marker",
        description: "Checks an essay against each rubric point and notes the evidence.",
        instructions:
          "Score each rubric point separately. Quote the sentence that supports each score.",
        modelId: "claude-sonnet",
        toolIds: [],
        color: "violet",
      },
      18,
    ),
    agent(
      "feedback-writer",
      {
        name: "Feedback Writer",
        role: "Encouraging teacher",
        description: "Writes kind, specific feedback with two clear next steps.",
        instructions: "Start with a genuine strength. Give two specific, doable next steps.",
        modelId: "claude-haiku",
        toolIds: [],
        color: "teal",
      },
      18,
    ),
    agent(
      "inbox-sorter",
      {
        name: "Inbox Sorter",
        role: "Customer care assistant",
        description: "Reads each message, finds the topic and flags anything urgent.",
        instructions: "Be careful with customer details. Never send replies on your own.",
        modelId: "gpt-mini",
        toolIds: ["gmail"],
        color: "amber",
      },
      14,
    ),
    agent(
      "reply-writer",
      {
        name: "Reply Writer",
        role: "Friendly support writer",
        description: "Drafts warm, accurate replies for a person to review and send.",
        instructions: "Keep replies short and friendly. Confirm next steps and timelines.",
        modelId: "claude-sonnet",
        toolIds: ["gmail"],
        color: "cobalt",
      },
      14,
    ),
    agent(
      "report-writer",
      {
        name: "Report Writer",
        role: "Business analyst",
        description: "Turns weekly numbers into a short update anyone can read.",
        instructions: "Lead with the headline change. Keep the email under 150 words.",
        modelId: "gemini-flash",
        toolIds: ["sheets", "gmail"],
        color: "teal",
      },
      10,
    ),
    agent(
      "client-agent",
      {
        name: "Client Agent",
        role: "Represents the customer",
        description: "Keeps track of the customer’s needs and budget, and checks every offer.",
        instructions:
          "Remember the budget and must-haves. Only accept options that meet every requirement.",
        modelId: "claude-sonnet",
        toolIds: [],
        color: "cobalt",
      },
      7,
    ),
    agent(
      "salesman-agent",
      {
        name: "Salesman Agent",
        role: "Product advisor",
        description: "Finds suitable products in the catalog and explains the trade-offs.",
        instructions:
          "Use only facts from the catalog. Never invent prices or say a purchase was made.",
        modelId: "gpt-mini",
        toolIds: ["sheets"],
        color: "coral",
      },
      7,
    ),
    agent(
      "support-agent",
      {
        name: "Support Agent",
        role: "Order support",
        description: "Understands the customer’s issue and gathers the order details.",
        instructions: "Be considerate, protect order details and confirm the order number.",
        modelId: "claude-sonnet",
        toolIds: ["shopify"],
        color: "violet",
      },
      5,
    ),
    agent(
      "task-planner",
      {
        name: "Task Planner",
        role: "Organiser",
        description: "Breaks a request into clear, ordered steps before any work starts.",
        instructions: "List the steps in order. Point out anything that is missing or unclear.",
        modelId: "claude-haiku",
        toolIds: ["search"],
        color: "sky",
      },
      3,
    ),
    agent(
      "draft-writer",
      {
        name: "Draft Writer",
        role: "Writer",
        description: "Turns a plan into a tidy first draft that’s ready to review.",
        instructions: "Write plainly. Use headings and short lists so the draft is easy to scan.",
        modelId: "claude-sonnet",
        toolIds: ["docs"],
        color: "violet",
      },
      3,
    ),
    agent(
      "refund-agent",
      {
        name: "Refund Agent",
        role: "Resolution drafter",
        description: "Checks order facts and drafts a refund reply for a person to approve.",
        instructions:
          "Explain the next step clearly. Draft actions for approval — never issue refunds.",
        modelId: "claude-haiku",
        toolIds: ["shopify"],
        color: "amber",
      },
      5,
    ),
  ];
}
