import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/features/public/auth-page";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {},
  head: () =>
    pageMeta(
      "Create your account · Sedata.AI",
      "Create a Sedata.AI account and start building agent workflows.",
    ),
  component: Screen,
});

function Screen() {
  const { redirect } = Route.useSearch();
  return <AuthPage mode="signup" redirect={redirect} />;
}
