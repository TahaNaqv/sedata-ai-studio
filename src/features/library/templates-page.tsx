import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, LoaderCircle, Repeat2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AgentAvatar, IntegrationLogo } from "@/components/identity";
import { Card, Page, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReadOnlyFlow } from "@/components/workflow/read-only-flow";
import type { Agent, Integration, Template } from "@/domain/types";
import { useAgents, useCreateFromTemplate, useIntegrations } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { templates } from "@/mocks/scenarios";

type Filter = "All" | Template["audience"];
const filters: Filter[] = ["All", "Students", "Teachers", "Small business", "Office"];

export function TemplatesPage() {
  const agents = useAgents();
  const integrations = useIntegrations();
  const create = useCreateFromTemplate();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("All");
  const [preview, setPreview] = useState<Template | null>(null);
  const [creatingId, setCreatingId] = useState<string | null>(null);

  const visible = templates.filter((template) => filter === "All" || template.audience === filter);

  const applyTemplate = (template: Template) => {
    setCreatingId(template.id);
    create.mutate(template.id, {
      onSuccess: (workflow) => {
        toast.success(`“${workflow.name}” added to your workflows`);
        void navigate({
          to: "/workflow/$id",
          params: { id: workflow.id },
          search: { tab: "build" },
        });
      },
      onError: (err) => {
        toast.error(err.message);
        setCreatingId(null);
      },
    });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Library"
        title="Templates"
        description="Ready-made workflows for common tasks. Use one as a starting point — you can change every step."
      />

      <div
        role="tablist"
        aria-label="Filter by audience"
        className="mt-6 flex flex-wrap gap-1 rounded-xl bg-muted p-1 sm:w-fit"
      >
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={filter === item}
            onClick={() => setFilter(item)}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors",
              filter === item
                ? "bg-card shadow-card"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            agents={agents.data ?? []}
            integrations={integrations.data ?? []}
            creating={creatingId === template.id}
            disabled={create.isPending}
            onPreview={() => setPreview(template)}
            onUse={() => applyTemplate(template)}
          />
        ))}
      </ul>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-4xl">
          {preview ? (
            <>
              <DialogHeader>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                  {preview.audience}
                </p>
                <DialogTitle className="font-display text-xl">{preview.name}</DialogTitle>
                <DialogDescription>{preview.description}</DialogDescription>
              </DialogHeader>
              <div className="h-[340px] overflow-hidden rounded-xl border border-border">
                <ReadOnlyFlow
                  label={`Preview: ${preview.name}`}
                  nodes={preview.nodes}
                  edges={preview.edges}
                  agents={agents.data ?? []}
                  integrations={integrations.data ?? []}
                  animateIn
                  fitPadding={0.12}
                />
              </div>
              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Example request</dt>
                  <dd className="mt-1 italic">“{preview.prompt}”</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Sample input</dt>
                  <dd className="mt-1 line-clamp-3">{preview.sampleInput}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Turn limit</dt>
                  <dd className="mt-1 flex items-center gap-1.5">
                    <Repeat2 className="size-4 text-muted-foreground" aria-hidden="true" />
                    Up to {preview.turnLimit} agent turns
                  </dd>
                </div>
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreview(null)}>
                  Close
                </Button>
                <Button onClick={() => applyTemplate(preview)} disabled={create.isPending}>
                  {creatingId === preview.id ? <LoaderCircle className="animate-spin" /> : null}
                  Use this template <ArrowRight />
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </Page>
  );
}

function TemplateCard({
  template,
  agents,
  integrations,
  creating,
  disabled,
  onPreview,
  onUse,
}: {
  template: Template;
  agents: Agent[];
  integrations: Integration[];
  creating: boolean;
  disabled: boolean;
  onPreview: () => void;
  onUse: () => void;
}) {
  const usedAgents = agents.filter((agent) =>
    template.nodes.some((node) => node.agentId === agent.id),
  );
  const usedApps = integrations.filter((app) =>
    template.nodes.some((node) => node.integrationId === app.id),
  );

  return (
    <Card as="li" className="flex flex-col overflow-hidden">
      <div className="group relative h-40 overflow-hidden border-b border-border">
        <div className="pointer-events-none h-full" aria-hidden="true" inert>
          <ReadOnlyFlow
            label={template.name}
            nodes={template.nodes}
            edges={template.edges}
            agents={agents}
            integrations={integrations}
            controls={false}
            interactive={false}
            fitPadding={0.08}
          />
        </div>
        <button
          type="button"
          onClick={onPreview}
          tabIndex={-1}
          className="absolute inset-0 flex items-center justify-center bg-foreground/0 opacity-0 transition hover:bg-foreground/5 hover:opacity-100"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-raised">
            <Eye className="size-3.5" aria-hidden="true" /> Preview
            <span className="sr-only"> {template.name}</span>
          </span>
        </button>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          {template.audience}
        </p>
        <h2 className="mt-1 font-display text-base font-bold">{template.name}</h2>
        <p className="mt-1.5 flex-1 text-sm leading-6 text-muted-foreground">
          {template.description}
        </p>
        <div className="mt-4 flex items-center gap-3">
          <span
            className="flex -space-x-1.5"
            role="img"
            aria-label={`Agents: ${usedAgents.map((agent) => agent.name).join(", ")}`}
          >
            {usedAgents.map((agent) => (
              <AgentAvatar
                key={agent.id}
                name={agent.name}
                color={agent.color}
                size="xs"
                className="ring-2 ring-card"
              />
            ))}
          </span>
          {usedApps.length ? (
            <span
              className="flex gap-1"
              role="img"
              aria-label={`Apps: ${usedApps.map((app) => app.name).join(", ")}`}
            >
              {usedApps.map((app) => (
                <IntegrationLogo key={app.id} brand={app.brand} size="sm" />
              ))}
            </span>
          ) : null}
          <span className="ml-auto text-xs text-muted-foreground">
            {template.nodes.length} steps
          </span>
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onPreview}>
            Preview
          </Button>
          <Button className="flex-1" onClick={onUse} disabled={disabled}>
            {creating ? <LoaderCircle className="animate-spin" /> : null}
            Use template
          </Button>
        </div>
      </div>
    </Card>
  );
}
