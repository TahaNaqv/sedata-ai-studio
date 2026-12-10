import { createFileRoute } from "@tanstack/react-router";
import { NewWorkflowPage } from "@/components/pages-public";

export const Route = createFileRoute("/new")({
  component: NewWorkflowPage,
  head: () => ({ meta: [
    { title: "Create a workflow · Sedata.AI" },
    { name: "description", content: "Describe a task in everyday words and create an editable sample workflow." },
    { property: "og:title", content: "Create a workflow · Sedata.AI" },
    { property: "og:description", content: "Turn a plain-language task into an editable workflow." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});