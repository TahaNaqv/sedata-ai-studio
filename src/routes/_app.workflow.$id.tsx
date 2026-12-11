import { createFileRoute } from "@tanstack/react-router";

import { WorkflowPage, type WorkflowTab } from "@/features/workflow/workflow-page";
import { pageMeta } from "@/lib/meta";

const tabs: WorkflowTab[] = ["build", "run", "tests", "versions"];

export const Route = createFileRoute("/_app/workflow/$id")({
  validateSearch: (search: Record<string, unknown>): { tab: WorkflowTab } => ({
    tab: tabs.includes(search["tab"] as WorkflowTab) ? (search["tab"] as WorkflowTab) : "build",
  }),
  head: () =>
    pageMeta(
      "Workflow builder · Sedata.AI",
      "Build, run, test and compare versions of a multi-agent workflow.",
    ),
  component: Screen,
});

function Screen() {
  const { id } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <WorkflowPage
      workflowId={id}
      tab={tab}
      onTabChange={(next) => void navigate({ search: { tab: next }, replace: true })}
    />
  );
}
