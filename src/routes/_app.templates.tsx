import { createFileRoute } from "@tanstack/react-router";

import { TemplatesPage } from "@/features/library/templates-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/_app/templates")({
  head: () =>
    pageMeta(
      "Templates · Sedata.AI",
      "Start from ready-made workflows for students, teachers, small businesses and office teams.",
    ),
  component: TemplatesPage,
});
