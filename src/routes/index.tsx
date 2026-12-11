import { createFileRoute } from "@tanstack/react-router";

import { LandingPage } from "@/features/public/landing-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/")({
  head: () =>
    pageMeta(
      "Sedata.AI — Build multi-agent workflows from a sentence",
      "Describe a task in everyday words and Sedata.AI turns it into a visual workflow of AI agents you can review, run and monitor.",
    ),
  component: LandingPage,
});
