import { createFileRoute } from "@tanstack/react-router";

import { WorkflowPage, type WorkflowTab } from "@/features/workflow/workflow-page";
import { pageMeta } from "@/lib/meta";

const tabs: WorkflowTab[] = ["build", "run", "tests", "versions"];

export const Route = createFileRoute("/_app/workflow/$id")({
  // `tab` is optional so plain /workflow/<id> links open Build without a redirect.
  validateSearch: (search: Record<string, unknown>): { tab?: WorkflowTab } =>
    tabs.includes(search["tab"] as WorkflowTab) ? { tab: search["tab"] as WorkflowTab } : {},
  head: () =>
    pageMeta(
      "Workflow builder · Sedata.AI",
      "Build, run, test and compare versions of a multi-agent workflow.",
    ),
  component: Screen,
});

function Screen() {
  const { id } = Route.useParams();
  const { tab = "build" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <WorkflowPage
      workflowId={id}
      tab={tab}
      onTabChange={(next) => void navigate({ search: { tab: next }, replace: true })}
    />
  );
}
