import { createFileRoute } from "@tanstack/react-router";

import { RunDetailPage } from "@/features/history/run-detail-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/_app/history_/$runId")({
  head: () =>
    pageMeta(
      "Run details · Sedata.AI",
      "See each step of a workflow run, the full agent conversation and the result.",
    ),
  component: Screen,
});

function Screen() {
  const { runId } = Route.useParams();
  return <RunDetailPage runId={runId} />;
}
