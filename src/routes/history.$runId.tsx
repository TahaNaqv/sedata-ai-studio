import { createFileRoute } from "@tanstack/react-router";
import { RunDetailPage } from "@/components/pages-workspace";

export const Route = createFileRoute("/history/$runId")({
  component: RunDetailRoute,
  head: () => ({ meta: [
    { title: "Run details · Sedata.AI" },
    { name: "description", content: "Inspect the sample messages, tool calls, outcome, and any errors in a workflow run." },
    { property: "og:title", content: "Run details · Sedata.AI" },
    { property: "og:description", content: "Inspect a workflow run step by step." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function RunDetailRoute() {
  const { runId } = Route.useParams();
  return <RunDetailPage runId={runId} />;
}