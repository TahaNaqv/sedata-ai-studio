import { createFileRoute } from "@tanstack/react-router";

import { NewWorkflowPage } from "@/features/create/new-workflow-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/_app/new")({
  validateSearch: (search: Record<string, unknown>): { prompt?: string } =>
    typeof search["prompt"] === "string" ? { prompt: search["prompt"].slice(0, 600) } : {},
  head: () =>
    pageMeta(
      "New workflow · Sedata.AI",
      "Describe a task in everyday words and get an editable workflow of agents.",
    ),
  component: Screen,
});

function Screen() {
  const { prompt } = Route.useSearch();
  return <NewWorkflowPage initialPrompt={prompt} />;
}
