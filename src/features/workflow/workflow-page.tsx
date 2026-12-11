import { useEdgesState, useNodesState, type Edge } from "@xyflow/react";
import { Link, useBlocker } from "@tanstack/react-router";
import {
  ChevronLeft,
  CircleCheck,
  CircleDot,
  FlaskConical,
  GitBranch,
  LoaderCircle,
  Play,
  Save,
  Shapes,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState, ErrorState, Skeleton } from "@/components/page";
import { WorkflowStatusBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toFlowEdge, toFlowNode, type StepFlowNode } from "@/components/workflow/step-node";
import { graphSignature, validateWorkflow } from "@/domain/graph";
import type {
  Agent,
  Integration,
  Run,
  Workflow,
  WorkflowEdge,
  WorkflowNode,
  WorkflowSettings,
  WorkflowVersion,
} from "@/domain/types";
import {
  useAgents,
  useIntegrations,
  useRestoreVersion,
  useSaveWorkflow,
  useWorkflow,
} from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { runService } from "@/services";

import { BuildTab } from "./build-tab";
import { RunTab } from "./run-tab";
import { TestsTab } from "./tests-tab";
import { useRunPlayer } from "./use-run-player";
import { VersionsTab } from "./versions-tab";

export type WorkflowTab = "build" | "run" | "tests" | "versions";

const tabs: { id: WorkflowTab; label: string; icon: typeof Shapes }[] = [
  { id: "build", label: "Build", icon: Shapes },
  { id: "run", label: "Run", icon: Play },
  { id: "tests", label: "Tests", icon: FlaskConical },
  { id: "versions", label: "Versions", icon: GitBranch },
];

export function WorkflowPage({
  workflowId,
  tab,
  onTabChange,
}: {
  workflowId: string;
  tab: WorkflowTab;
  onTabChange: (tab: WorkflowTab) => void;
}) {
  const workflow = useWorkflow(workflowId);
  const agents = useAgents();
  const integrations = useIntegrations();

  if (workflow.isPending || agents.isPending || integrations.isPending) {
    return <EditorSkeleton />;
  }
  if (workflow.isError || agents.isError || integrations.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void workflow.refetch();
          void agents.refetch();
          void integrations.refetch();
        }}
      />
    );
  }
  if (!workflow.data) {
    return (
      <EmptyState
        icon={Shapes}
        title="We couldn’t find that workflow"
        description="It may have been deleted, or the demo data was reset."
        className="py-24"
      >
        <Button asChild>
          <Link to="/dashboard">Back to your workflows</Link>
        </Button>
      </EmptyState>
    );
  }

  return (
    <WorkflowEditor
      // Remount the editor when a different workflow is opened.
      key={workflow.data.id}
      workflow={workflow.data}
      agents={agents.data}
      integrations={integrations.data}
      tab={tab}
      onTabChange={onTabChange}
    />
  );
}

function toFlow(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  context: { agents: Agent[]; integrations: Integration[] },
) {
  return {
    nodes: nodes.map((node) => toFlowNode(node, context)),
    edges: edges.map((edge) => toFlowEdge(edge)),
  };
}

function toRecordNodes(nodes: StepFlowNode[]): WorkflowNode[] {
  return nodes.map((node) => ({ ...node.data.step, position: node.position }));
}

function toRecordEdges(edges: Edge[]): WorkflowEdge[] {
  return edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    ...(typeof edge.label === "string" && edge.label ? { label: edge.label } : {}),
  }));
}

function WorkflowEditor({
  workflow,
  agents,
  integrations,
  tab,
  onTabChange,
}: {
  workflow: Workflow;
  agents: Agent[];
  integrations: Integration[];
  tab: WorkflowTab;
  onTabChange: (tab: WorkflowTab) => void;
}) {
  const initial = useMemo(
    () => toFlow(workflow.nodes, workflow.edges, { agents, integrations }),
    // Only on first load; later reloads go through `loadFrom`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [name, setName] = useState(workflow.name);
  const [settings, setSettings] = useState<WorkflowSettings>(workflow.settings);
  const [nodes, setNodes, onNodesChange] = useNodesState<StepFlowNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const [savedSignature, setSavedSignature] = useState(() =>
    graphSignature(workflow.name, workflow.nodes, workflow.edges, workflow.settings),
  );
  const [discardOpen, setDiscardOpen] = useState(false);

  const save = useSaveWorkflow(workflow.id);
  const restore = useRestoreVersion(workflow.id);

  const recordNodes = useMemo(() => toRecordNodes(nodes), [nodes]);
  const recordEdges = useMemo(() => toRecordEdges(edges), [edges]);
  const issues = useMemo(
    () => validateWorkflow(recordNodes, recordEdges),
    [recordNodes, recordEdges],
  );
  const signature = graphSignature(name.trim(), recordNodes, recordEdges, settings);
  const dirty = signature !== savedSignature;
  const latestVersion = workflow.versions[0];

  // Keep agent / app details on the canvas fresh when they change elsewhere (e.g. connecting Gmail).
  useEffect(() => {
    setNodes((current) =>
      current.map((node) => {
        const fresh = toFlowNode(node.data.step, { agents, integrations });
        return {
          ...node,
          data: { ...node.data, agent: fresh.data.agent, integration: fresh.data.integration },
        };
      }),
    );
  }, [agents, integrations, setNodes]);

  const loadFrom = useCallback(
    (source: Pick<Workflow, "name" | "nodes" | "edges" | "settings">) => {
      const flow = toFlow(source.nodes, source.edges, { agents, integrations });
      setName(source.name);
      setSettings(source.settings);
      setNodes(flow.nodes);
      setEdges(flow.edges);
      setSavedSignature(graphSignature(source.name, source.nodes, source.edges, source.settings));
    },
    [agents, integrations, setEdges, setNodes],
  );

  const handleSave = useCallback(() => {
    if (!dirty || save.isPending) return;
    save.mutate(
      { draft: { name, nodes: recordNodes, edges: recordEdges, settings } },
      {
        onSuccess: (saved) => {
          setName(saved.name);
          setSavedSignature(graphSignature(saved.name, saved.nodes, saved.edges, saved.settings));
          const version = saved.versions[0];
          toast.success(`Saved · Version ${version?.number ?? 1}`, {
            description:
              saved.status === "ready"
                ? "Your workflow is ready to run."
                : "Saved as a draft — the checks panel shows what still needs attention.",
          });
        },
        onError: (error) => toast.error(error.message),
      },
    );
  }, [dirty, name, recordEdges, recordNodes, save, settings]);

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSave]);

  const handleRestore = (version: WorkflowVersion, onDone: () => void) => {
    restore.mutate(version.id, {
      onSuccess: (restored) => {
        loadFrom(restored);
        onDone();
        toast.success(`Restored version ${version.number}`, {
          description: `Saved as version ${restored.versions[0]?.number ?? ""}. Nothing was deleted.`,
        });
      },
      onError: (error) => toast.error(error.message),
    });
  };

  // Run player lives here so a run keeps playing when you switch tabs.
  const onRunFinished = useCallback((run: Run) => {
    if (run.status === "completed")
      toast.success("Run completed", { description: "The final result is ready." });
    else if (run.status === "failed")
      toast.error("Run failed", { description: run.failure?.title });
    else if (run.status === "turn-limit")
      toast.warning("Turn limit reached", {
        description: "The agents ran out of turns before finishing.",
      });
    else toast("Run stopped", { description: "Partial results were saved to history." });
  }, []);
  const player = useRunPlayer(onRunFinished);

  const startRun = (input: string, simulateFailure: boolean) => {
    const plan = runService.plan(
      {
        id: workflow.id,
        name: name.trim() || workflow.name,
        scenario: workflow.scenario,
        nodes: recordNodes,
        edges: recordEdges,
        settings,
      },
      input,
      { simulateFailure },
    );
    player.start(plan, {
      workflowId: workflow.id,
      workflowName: name.trim() || workflow.name,
      input,
    });
  };

  // Warn before leaving with unsaved changes (FR-08). Tab switches stay on this page.
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => dirty && current.pathname !== next.pathname,
    enableBeforeUnload: () => dirty,
    withResolver: true,
  });

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-[560px] flex-col">
      <div className="flex flex-col gap-3 border-b border-border bg-card px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm" aria-label="Back to workflows">
            <Link to="/dashboard">
              <ChevronLeft />
            </Link>
          </Button>
          <label htmlFor="workflow-name" className="sr-only">
            Workflow name
          </label>
          <Input
            id="workflow-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            className="h-9 min-w-0 max-w-md border-transparent bg-transparent px-2 font-display text-lg font-bold shadow-none md:text-lg hover:border-border focus-visible:border-input"
          />
          <WorkflowStatusBadge status={workflow.status} />
          {latestVersion ? (
            <span className="hidden rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground sm:inline">
              v{latestVersion.number}
            </span>
          ) : null}
          <span
            className={cn(
              "ml-1 hidden items-center gap-1 whitespace-nowrap text-xs font-medium xl:inline-flex",
              dirty ? "text-status-running" : "text-muted-foreground",
            )}
            aria-live="polite"
          >
            {dirty ? (
              <CircleDot className="size-3.5" aria-hidden="true" />
            ) : (
              <CircleCheck className="size-3.5 text-status-completed" aria-hidden="true" />
            )}
            {dirty ? "Unsaved changes" : "All changes saved"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <nav
            role="tablist"
            aria-label="Workflow sections"
            className="flex flex-1 gap-1 overflow-x-auto rounded-xl bg-muted p-1 lg:flex-none"
          >
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    "relative inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors lg:flex-none",
                    active
                      ? "bg-card text-foreground shadow-card"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {item.label}
                  {item.id === "run" && player.state.status === "running" ? (
                    <span
                      className="size-1.5 animate-status-pulse rounded-full bg-status-running"
                      aria-label="Running"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDiscardOpen(true)}
              disabled={!dirty || save.isPending}
              className="hidden sm:inline-flex"
            >
              <Undo2 /> Discard
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!dirty || save.isPending}
              title="Save (Ctrl+S)"
            >
              {save.isPending ? <LoaderCircle className="animate-spin" /> : <Save />}
              Save
            </Button>
          </div>
        </div>
      </div>

      <div
        className="min-h-0 flex-1"
        role="tabpanel"
        aria-label={tabs.find((item) => item.id === tab)?.label}
      >
        {tab === "build" ? (
          <BuildTab
            nodes={nodes}
            edges={edges}
            setNodes={setNodes}
            setEdges={setEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            agents={agents}
            integrations={integrations}
            issues={issues}
            settings={settings}
            setSettings={setSettings}
            prompt={workflow.prompt}
          />
        ) : null}
        {tab === "run" ? (
          <RunTab
            workflow={workflow}
            name={name}
            nodes={recordNodes}
            edges={recordEdges}
            settings={settings}
            agents={agents}
            integrations={integrations}
            issues={issues}
            dirty={dirty}
            player={player.state}
            onStart={startRun}
            onStop={player.stop}
            onReset={player.reset}
          />
        ) : null}
        {tab === "tests" ? (
          <TestsTab workflow={workflow} integrations={integrations} dirty={dirty} />
        ) : null}
        {tab === "versions" ? (
          <VersionsTab
            workflow={workflow}
            agents={agents}
            integrations={integrations}
            dirty={dirty}
            restoring={restore.isPending}
            onRestore={handleRestore}
          />
        ) : null}
      </div>

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard unsaved changes?"
        description={`The workflow will go back to version ${latestVersion?.number ?? 1}, the last one you saved.`}
        confirmLabel="Discard changes"
        destructive
        onConfirm={() => {
          loadFrom(workflow);
          setDiscardOpen(false);
          toast("Changes discarded");
        }}
      />

      <ConfirmDialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.status === "blocked") blocker.reset();
        }}
        title="Leave without saving?"
        description="You have unsaved changes to this workflow. If you leave now, they will be lost."
        cancelLabel="Stay and keep editing"
        confirmLabel="Leave without saving"
        destructive
        onConfirm={() => {
          if (blocker.status === "blocked") blocker.proceed();
        }}
      />
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col" aria-busy="true">
      <div className="flex items-center gap-3 border-b border-border bg-card px-6 py-3">
        <Skeleton className="h-8 w-8" />
        <Skeleton className="h-6 w-64" />
        <Skeleton className="ml-auto h-9 w-80" />
      </div>
      <div className="grid flex-1 grid-cols-[240px_1fr_320px] gap-px bg-border max-lg:grid-cols-1">
        <div className="space-y-3 bg-card p-4 max-lg:hidden">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
        <div className="canvas-surface" />
        <div className="space-y-3 bg-card p-4 max-lg:hidden">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading workflow…</span>
    </div>
  );
}
