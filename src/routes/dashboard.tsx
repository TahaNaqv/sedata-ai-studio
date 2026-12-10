import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/components/pages-workspace";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
  head: () => ({ meta: [
    { title: "Workspace dashboard · Sedata.AI" },
    { name: "description", content: "Review and organize your Sedata.AI demo workflows." },
    { property: "og:title", content: "Workspace dashboard · Sedata.AI" },
    { property: "og:description", content: "Review and organize your demo workflows." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});