import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/_app/dashboard")({
  head: () =>
    pageMeta("Dashboard · Sedata.AI", "Your workflows, recent runs and workspace at a glance."),
  component: DashboardPage,
});
