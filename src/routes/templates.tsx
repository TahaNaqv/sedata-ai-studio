import { createFileRoute } from "@tanstack/react-router";
import { TemplatesPage } from "@/components/pages-workspace";

export const Route = createFileRoute("/templates")({
  component: TemplatesPage,
  head: () => ({ meta: [
    { title: "Workflow templates · Sedata.AI" },
    { name: "description", content: "Start from editable sample workflows for study, support, and product research." },
    { property: "og:title", content: "Workflow templates · Sedata.AI" },
    { property: "og:description", content: "Browse editable workflow examples for common tasks." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});