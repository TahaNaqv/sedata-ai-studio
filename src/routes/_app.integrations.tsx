import { createFileRoute } from "@tanstack/react-router";

import { IntegrationsPage } from "@/features/library/integrations-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/_app/integrations")({
  head: () =>
    pageMeta(
      "Integrations · Sedata.AI",
      "Connect Gmail, Google Sheets, Shopify and other apps your agents use.",
    ),
  component: IntegrationsPage,
});
