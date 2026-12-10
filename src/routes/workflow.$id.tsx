import { createFileRoute } from "@tanstack/react-router";
import { WorkflowPage } from "@/components/workflow-editor";

export const Route = createFileRoute("/workflow/$id")({
  component: WorkflowRoute,
  head: () => ({ meta: [
    { title: "Workflow builder · Sedata.AI" },
    { name: "description", content: "Edit workflow steps, review connections, test a run, and compare saved versions." },
    { property: "og:title", content: "Workflow builder · Sedata.AI" },
    { property: "og:description", content: "Edit, test, and review a simulated workflow." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function WorkflowRoute() {
  const { id } = Route.useParams();
  return <WorkflowPage workflowId={id} />;
}