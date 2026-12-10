import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/pages-public";

export const Route = createFileRoute("/signup")({
  component: () => <LoginPage initialMode="signup" />,
  head: () => ({ meta: [
    { title: "Create a Sedata.AI demo account" },
    { name: "description", content: "Try the Sedata.AI interface with a local-only sample account." },
    { property: "og:title", content: "Create a Sedata.AI demo account" },
    { property: "og:description", content: "Explore a local-only sample workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});