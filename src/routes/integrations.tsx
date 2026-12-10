import { createFileRoute } from "@tanstack/react-router";
import { IntegrationsPage } from "@/components/pages-workspace";

export const Route = createFileRoute("/integrations")({
  component: IntegrationsPage,
  head: () => ({ meta: [
    { title: "Sample connections · Sedata.AI" },
    { name: "description", content: "Review simulated connections for Gmail, Google Sheets, Shopify, and Web Search." },
    { property: "og:title", content: "Sample connections · Sedata.AI" },
    { property: "og:description", content: "Manage simulated app connections for the demo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});