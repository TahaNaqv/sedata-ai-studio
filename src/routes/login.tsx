import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/features/public/auth-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {},
  head: () => pageMeta("Log in · Sedata.AI", "Log in to open your Sedata.AI workflows."),
  component: Screen,
});

function Screen() {
  const { redirect } = Route.useSearch();
  return <AuthPage mode="login" redirect={redirect} />;
}
