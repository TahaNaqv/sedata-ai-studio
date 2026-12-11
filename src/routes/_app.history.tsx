import { createFileRoute } from "@tanstack/react-router";

import { HistoryPage } from "@/features/history/history-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/_app/history")({
  head: () =>
    pageMeta(
      "Run history · Sedata.AI",
      "Review past workflow runs, their duration, turns and outcome.",
    ),
  component: HistoryPage,
});
