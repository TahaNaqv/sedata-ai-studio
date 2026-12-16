import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  FilePlus2,
  LayoutTemplate,
  LoaderCircle,
  PlugZap,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  Wand2,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { AgentAvatar, IntegrationLogo } from "@/components/identity";
import { Breadcrumbs, Card, FieldError, Page, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ReadOnlyFlow } from "@/components/workflow/read-only-flow";
import {
  useAgents,
  useCreateBlankWorkflow,
  useCreateWorkflow,
  useGenerateWorkflow,
  useIntegrations,
} from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { examplePrompts } from "@/mocks/scenarios";
import type { NewWorkflowInput } from "@/services";

const stages = [
  "Understanding your task",
  "Choosing the right agents",
  "Connecting the apps they need",
  "Laying out the workflow",
];
const STAGE_MS = 650;
const MAX_LENGTH = 600;

type Phase = "idle" | "thinking" | "ready";

export function NewWorkflowPage({ initialPrompt }: { initialPrompt?: string | undefined }) {
  const navigate = useNavigate();
  const id = useId();
  const [prompt, setPrompt] = useState(initialPrompt ?? "");
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState(0);
  const [draft, setDraft] = useState<NewWorkflowInput | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const generate = useGenerateWorkflow();
  const create = useCreateWorkflow();
  const createBlank = useCreateBlankWorkflow();
  const agents = useAgents();
  const integrations = useIntegrations();

  useEffect(() => {
    if (initialPrompt) setPrompt(initialPrompt);
  }, [initialPrompt]);

  // Walk through the visible stages while the plan is prepared.
  useEffect(() => {
    if (phase !== "thinking") return;
    if (stage >= stages.length) {
      if (draft) {
        setPhase("ready");
        window.setTimeout(() => resultRef.current?.focus(), 50);
      }
      return;
    }
    const timer = window.setTimeout(() => setStage((value) => value + 1), STAGE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, stage, draft]);

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault();
    const clean = prompt.trim();
    if (clean.length < 12) {
      setError("Add a little more detail — a full sentence works best.");
      textareaRef.current?.focus();
      return;
    }
    setError(null);
    setDraft(null);
    setStage(0);
    setPhase("thinking");
    generate.mutate(clean, {
      onSuccess: (result) => setDraft(result),
      onError: (err) => {
        setPhase("idle");
        setError(err.message);
      },
    });
  };

  const reset = () => {
    setPhase("idle");
    setDraft(null);
    setStage(0);
    window.setTimeout(() => textareaRef.current?.focus(), 30);
  };

  const openInBuilder = () => {
    if (!draft) return;
    create.mutate(draft, {
      onSuccess: (workflow) => {
        toast.success("Workflow created", { description: "Review the steps, then press Run." });
        void navigate({
          to: "/workflow/$id",
          params: { id: workflow.id },
          search: { tab: "build" },
        });
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const usedAgents = draft
    ? (agents.data ?? []).filter((agent) => draft.nodes.some((node) => node.agentId === agent.id))
    : [];
  const usedApps = draft
    ? (integrations.data ?? []).filter((app) =>
        draft.nodes.some((node) => node.integrationId === app.id),
      )
    : [];
  const missingApps = usedApps.filter((app) => !app.connected);

  return (
    <Page className="max-w-6xl">
      <Breadcrumbs items={[{ label: "Workflows", to: "/dashboard" }, { label: "New workflow" }]} />
      <PageHeader
        title="What would you like your agents to do?"
        description="Describe the task in everyday words. We’ll draft a workflow you can review and change before anything runs."
      />

      <Card className="mt-8 p-2">
        <form onSubmit={submit} className="rounded-lg bg-subtle p-4 sm:p-5">
          <label
            htmlFor={`${id}-prompt`}
            className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            Your task
          </label>
          <Textarea
            ref={textareaRef}
            id={`${id}-prompt`}
            value={prompt}
            maxLength={MAX_LENGTH}
            rows={3}
            autoFocus
            disabled={phase === "thinking"}
            placeholder="e.g. Read customer emails, sort the urgent ones, and draft polite replies."
            onChange={(event) => {
              setPrompt(event.target.value);
              setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit();
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
            className="mt-2 min-h-24 resize-none border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0 md:text-lg"
          />
          <FieldError id={`${id}-error`}>{error}</FieldError>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p id={`${id}-hint`} className="text-xs text-muted-foreground">
              {prompt.length}/{MAX_LENGTH} · Press Ctrl + Enter to create
            </p>
            <div className="flex gap-2">
              {phase === "ready" ? (
                <Button type="button" variant="outline" onClick={reset}>
                  <RotateCcw /> Try another prompt
                </Button>
              ) : null}
              <Button type="submit" className="ai-action" disabled={phase === "thinking"}>
                {phase === "thinking" ? <LoaderCircle className="animate-spin" /> : <Wand2 />}
                {phase === "ready" ? "Create again" : "Create workflow"}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {phase === "idle" ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <section aria-labelledby={`${id}-examples`}>
            <h2 id={`${id}-examples`} className="text-sm font-semibold">
              Try an example
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {examplePrompts.map((example) => (
                <li key={example.prompt}>
                  <button
                    type="button"
                    onClick={() => {
                      setPrompt(example.prompt);
                      setError(null);
                      textareaRef.current?.focus();
                    }}
                    className="flex h-full w-full items-start gap-3 rounded-xl border border-border bg-card p-4 text-left text-sm shadow-card transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {example.audience}
                      </span>
                      {example.prompt}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <aside className="space-y-2">
            <h2 className="text-sm font-semibold">Other ways to start</h2>
            <Link
              to="/templates"
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm shadow-card transition-colors hover:bg-muted/60"
            >
              <LayoutTemplate className="size-4 text-primary" aria-hidden="true" />
              <span className="flex-1 font-semibold">Use a template</span>
              <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
            </Link>
            <button
              type="button"
              disabled={createBlank.isPending}
              onClick={() =>
                createBlank.mutate(undefined, {
                  onSuccess: (workflow) =>
                    void navigate({
                      to: "/workflow/$id",
                      params: { id: workflow.id },
                      search: { tab: "build" },
                    }),
                  onError: (err) => toast.error(err.message),
                })
              }
              className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left text-sm shadow-card transition-colors hover:bg-muted/60 disabled:opacity-60"
            >
              {createBlank.isPending ? (
                <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
              ) : (
                <FilePlus2 className="size-4 text-primary" aria-hidden="true" />
              )}
              <span className="flex-1 font-semibold">Start from a blank canvas</span>
              <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
            </button>
          </aside>
        </div>
      ) : null}

      {phase === "thinking" ? (
        <Card className="mt-8 p-6" aria-live="polite" aria-busy="true">
          <ol className="relative space-y-3 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-px before:bg-border">
            {stages.map((label, index) => {
              const done = index < stage;
              const current = index === stage;
              return (
                <li
                  key={label}
                  className={cn(
                    "flex items-center gap-3 text-sm transition-opacity",
                    index > stage ? "opacity-40" : "opacity-100",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full",
                      done
                        ? "bg-status-completed/12 text-status-completed"
                        : current
                          ? "animate-stage-glow bg-primary/10 text-primary"
                          : "bg-muted",
                    )}
                  >
                    {done ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : current ? (
                      <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                  </span>
                  <span className={cn(current && "font-semibold")}>
                    {label}
                    {current ? "…" : ""}
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>
      ) : null}

      {phase === "ready" && draft ? (
        <div
          ref={resultRef}
          tabIndex={-1}
          className="mt-8 grid grid-cols-1 gap-6 outline-none animate-fade-up lg:grid-cols-[minmax(0,1fr)_320px]"
          aria-label="Your draft workflow"
        >
          <Card className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border px-5 py-3">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              <h2 className="font-display text-base font-bold">{draft.name}</h2>
              <span className="ml-auto text-xs text-muted-foreground">
                {draft.nodes.length} steps
              </span>
            </div>
            <div className="h-[380px] sm:h-[440px]">
              <ReadOnlyFlow
                label={`Draft workflow: ${draft.name}`}
                nodes={draft.nodes}
                edges={draft.edges}
                agents={agents.data ?? []}
                integrations={integrations.data ?? []}
                animateIn
                fitPadding={0.15}
              />
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="text-sm font-semibold">Agents in this workflow</h3>
              <ul className="mt-3 space-y-3">
                {usedAgents.map((agent) => (
                  <li key={agent.id} className="flex items-start gap-3">
                    <AgentAvatar name={agent.name} color={agent.color} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{agent.name}</span>
                      <span className="block text-xs text-muted-foreground">{agent.role}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {usedApps.length ? (
                <>
                  <h3 className="mt-5 text-sm font-semibold">Apps it uses</h3>
                  <ul className="mt-3 space-y-2">
                    {usedApps.map((app) => (
                      <li key={app.id} className="flex items-center gap-3 text-sm">
                        <IntegrationLogo brand={app.brand} size="sm" />
                        <span className="flex-1">{app.name}</span>
                        <span
                          className={cn(
                            "text-xs font-medium",
                            app.connected ? "text-status-completed" : "text-status-failed",
                          )}
                        >
                          {app.connected ? "Connected" : "Not connected"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </Card>

            {missingApps.length ? (
              <div className="flex gap-3 rounded-xl border border-status-failed/25 bg-status-failed/5 p-4 text-sm">
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0 text-status-failed"
                  aria-hidden="true"
                />
                <p>
                  <span className="font-semibold">
                    {missingApps.map((app) => app.name).join(", ")}{" "}
                    {missingApps.length > 1 ? "aren’t" : "isn’t"} connected yet.
                  </span>{" "}
                  You can still open the workflow; connect it in{" "}
                  <Link to="/integrations" className="font-semibold text-primary hover:underline">
                    <PlugZap className="mr-0.5 inline size-3.5" aria-hidden="true" />
                    Integrations
                  </Link>{" "}
                  before running.
                </p>
              </div>
            ) : null}

            <Button
              size="lg"
              className="w-full"
              onClick={openInBuilder}
              disabled={create.isPending}
            >
              {create.isPending ? <LoaderCircle className="animate-spin" /> : null}
              Open in the builder <ArrowRight />
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Nothing runs until you press Run. You can change every step.
            </p>
          </div>
        </div>
      ) : null}
    </Page>
  );
}
