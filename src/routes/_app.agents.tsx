import { createFileRoute } from "@tanstack/react-router";

import { AgentsPage } from "@/features/library/agents-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/_app/agents")({
  head: () =>
    pageMeta(
      "Agents · Sedata.AI",
      "Create and configure reusable agents with roles, instructions, models and app access.",
    ),
  component: AgentsPage,
});
