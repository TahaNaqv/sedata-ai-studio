import { createFileRoute } from "@tanstack/react-router";
import { HistoryPage } from "@/components/pages-workspace";

export const Route = createFileRoute("/history")({
  component: HistoryPage,
  head: () => ({ meta: [
    { title: "Run history · Sedata.AI" },
    { name: "description", content: "Review simulated workflow runs, durations, outcomes, and failures." },
    { property: "og:title", content: "Run history · Sedata.AI" },
    { property: "og:description", content: "Review sample run outcomes and activity." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});