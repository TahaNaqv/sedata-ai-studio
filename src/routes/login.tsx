import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/pages-public";

export const Route = createFileRoute("/login")({
  component: () => <LoginPage initialMode="login" />,
  head: () => ({ meta: [
    { title: "Log in to Sedata.AI" },
    { name: "description", content: "Enter the Sedata.AI sample workspace using a clearly labelled demo account." },
    { property: "og:title", content: "Log in to Sedata.AI" },
    { property: "og:description", content: "Open the Sedata.AI sample workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});