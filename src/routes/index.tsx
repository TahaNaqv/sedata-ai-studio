import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/pages-public";

export const Route = createFileRoute("/")({
  component: LandingPage,
  head: () => ({ meta: [
    { title: "Sedata.AI — A clearer way to coordinate helpful agents" },
    { name: "description", content: "Explore a frontend demo for creating, testing, and reviewing multi-agent workflows." },
    { property: "og:title", content: "Sedata.AI — A clearer way to coordinate helpful agents" },
    { property: "og:description", content: "Create and review sample workflows in a friendly no-code workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});
