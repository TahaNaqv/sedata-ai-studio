import { createFileRoute } from "@tanstack/react-router";
import { AgentsPage } from "@/components/pages-workspace";

export const Route = createFileRoute("/agents")({
  component: AgentsPage,
  head: () => ({ meta: [
    { title: "Agent library · Sedata.AI" },
    { name: "description", content: "Browse and configure sample agents, instructions, models, and tool access." },
    { property: "og:title", content: "Agent library · Sedata.AI" },
    { property: "og:description", content: "Configure sample agent roles and tools." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});