import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type OnEdgesChange,
  type OnNodesChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CircleCheck,
  ExternalLink,
  GripVertical,
  Link2,
  MousePointerClick,
  Plus,
  Trash2,
  TriangleAlert,
  Unlink,
  X,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { AgentAvatar, IntegrationLogo } from "@/components/identity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { kindMeta } from "@/components/workflow/step-kind";
import {
  nodeTypes,
  toFlowEdge,
  toFlowNode,
  type StepFlowNode,
} from "@/components/workflow/step-flow";
import {
  makeId,
  NODE_HEIGHT,
  NODE_WIDTH,
  nodeKindHint,
  nodeKindLabel,
  type WorkflowIssue,
} from "@/domain/graph";
import type { Agent, Integration, NodeKind, WorkflowNode, WorkflowSettings } from "@/domain/types";
import { FitOnResize } from "@/components/workflow/read-only-flow";
import { useCompactLayout } from "@/hooks/use-media-query";
import { useTheme } from "@/hooks/use-theme";
import { modelName } from "@/mocks/catalog";
import { cn } from "@/lib/utils";

const kinds: NodeKind[] = ["input", "agent", "tool", "condition", "output"];
const DRAG_TYPE = "application/x-sedata-step";

const newStepDefaults: Record<NodeKind, Pick<WorkflowNode, "title" | "description">> = {
  input: { title: "Your input", description: "The information the workflow starts with" },
  agent: { title: "New agent step", description: "What this helper should do" },
  tool: { title: "Use an app", description: "An action in a connected app" },
  condition: { title: "Choose a path", description: "Decides where the work goes next" },
  output: { title: "Final result", description: "The result you’ll review" },
};

export interface BuildTabProps {
  nodes: StepFlowNode[];
  edges: Edge[];
  setNodes: React.Dispatch<React.SetStateAction<StepFlowNode[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  onNodesChange: OnNodesChange<StepFlowNode>;
  onEdgesChange: OnEdgesChange<Edge>;
  agents: Agent[];
  integrations: Integration[];
  issues: WorkflowIssue[];
  settings: WorkflowSettings;
  setSettings: (settings: WorkflowSettings) => void;
  prompt: string;
}

export function BuildTab(props: BuildTabProps) {
  return (
    <ReactFlowProvider>
      <BuildWorkspace {...props} />
    </ReactFlowProvider>
  );
}

function BuildWorkspace({
  nodes,
  edges,
  setNodes,
  setEdges,
  onNodesChange,
  onEdgesChange,
  agents,
  integrations,
  issues,
  settings,
  setSettings,
  prompt,
}: BuildTabProps) {
  const flow = useReactFlow<StepFlowNode, Edge>();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isMobile = useCompactLayout();
  const { resolvedTheme } = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [checksOpen, setChecksOpen] = useState(true);
  const selected = nodes.find((node) => node.selected);
  const issueByNode = useMemo(() => {
    const map = new Map<string, string>();
    for (const issue of issues)
      if (issue.nodeId && !map.has(issue.nodeId)) map.set(issue.nodeId, issue.message);
    return map;
  }, [issues]);

  const displayNodes = useMemo(
    () =>
      nodes.map((node) => {
        const fresh = toFlowNode(node.data.step, { agents, integrations });
        return { ...node, data: { ...fresh.data, issue: issueByNode.get(node.id) } };
      }),
    [nodes, agents, integrations, issueByNode],
  );

  const selectNode = useCallback(
    (id: string | null) => {
      setNodes((current) => current.map((node) => ({ ...node, selected: node.id === id })));
      setEdges((current) => current.map((edge) => ({ ...edge, selected: false })));
    },
    [setNodes, setEdges],
  );

  const addStep = useCallback(
    (kind: NodeKind, at?: { x: number; y: number }) => {
      let position = at;
      if (!position) {
        const rect = wrapperRef.current?.getBoundingClientRect();
        const center = rect
          ? flow.screenToFlowPosition({
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            })
          : { x: 0, y: 0 };
        position = { x: center.x - NODE_WIDTH / 2, y: center.y - NODE_HEIGHT / 2 };
        // Nudge down until the new step doesn't sit on top of another one.
        for (let attempt = 0; attempt < 8; attempt += 1) {
          const clash = nodes.some(
            (node) =>
              Math.abs(node.position.x - (position?.x ?? 0)) < 60 &&
              Math.abs(node.position.y - (position?.y ?? 0)) < 60,
          );
          if (!clash) break;
          position = { x: position.x + 28, y: position.y + 110 };
        }
      }
      const step: WorkflowNode = {
        id: makeId("step"),
        kind,
        position,
        ...newStepDefaults[kind],
        ...(kind === "agent" && agents[0] ? { agentId: agents[0].id } : {}),
      };
      const created = { ...toFlowNode(step, { agents, integrations }), selected: true };
      setNodes((current) => [...current.map((node) => ({ ...node, selected: false })), created]);
      setPaletteOpen(false);
      toast.success(`${nodeKindLabel[kind]} step added`, {
        description: "Connect it by dragging from its right edge to the next step.",
      });
    },
    [agents, integrations, flow, nodes, setNodes],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target)
        return;
      setEdges((current) => {
        if (
          current.some(
            (edge) => edge.source === connection.source && edge.target === connection.target,
          )
        ) {
          return current;
        }
        return addEdge(
          toFlowEdge({ id: makeId("link"), source: connection.source, target: connection.target }),
          current,
        );
      });
    },
    [setEdges],
  );

  const updateStep = useCallback(
    (id: string, patch: Partial<WorkflowNode>) => {
      setNodes((current) =>
        current.map((node) =>
          node.id === id
            ? { ...node, data: { ...node.data, step: { ...node.data.step, ...patch } } }
            : node,
        ),
      );
    },
    [setNodes],
  );

  const removeStep = useCallback(
    (id: string) => {
      const title = nodes.find((node) => node.id === id)?.data.step.title ?? "Step";
      setNodes((current) => current.filter((node) => node.id !== id));
      setEdges((current) => current.filter((edge) => edge.source !== id && edge.target !== id));
      toast(`“${title}” was removed`);
    },
    [nodes, setNodes, setEdges],
  );

  const focusIssue = (issue: WorkflowIssue) => {
    if (!issue.nodeId) return;
    const node = nodes.find((item) => item.id === issue.nodeId);
    if (!node) return;
    selectNode(node.id);
    void flow.setCenter(node.position.x + NODE_WIDTH / 2, node.position.y + NODE_HEIGHT / 2, {
      zoom: 1,
      duration: 400,
    });
  };

  const palette = <Palette onAdd={(kind) => addStep(kind)} />;
  const inspector = selected ? (
    <StepInspector
      key={selected.id}
      node={selected}
      nodes={nodes}
      edges={edges}
      agents={agents}
      integrations={integrations}
      onChange={(patch) => updateStep(selected.id, patch)}
      onRemove={() => removeStep(selected.id)}
      onConnect={(target) =>
        onConnect({ source: selected.id, target, sourceHandle: null, targetHandle: null })
      }
      onDisconnect={(edgeId) => setEdges((current) => current.filter((edge) => edge.id !== edgeId))}
      onRenameEdge={(edgeId, label) =>
        setEdges((current) =>
          current.map((edge) =>
            edge.id === edgeId ? { ...edge, label: label || undefined } : edge,
          ),
        )
      }
      onClose={() => selectNode(null)}
    />
  ) : (
    <WorkflowSettingsPanel
      settings={settings}
      setSettings={setSettings}
      prompt={prompt}
      nodes={nodes}
    />
  );

  const blocking = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");

  return (
    <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[232px_minmax(0,1fr)_320px]">
      <aside
        className="hidden min-h-0 overflow-y-auto border-r border-border bg-card lg:block"
        aria-label="Add steps"
      >
        {palette}
      </aside>

      <div
        ref={wrapperRef}
        className="sedata-flow canvas-surface relative min-h-[460px]"
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes(DRAG_TYPE)) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }
        }}
        onDrop={(event) => {
          const kind = event.dataTransfer.getData(DRAG_TYPE) as NodeKind;
          if (!kinds.includes(kind)) return;
          event.preventDefault();
          const point = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
          addStep(kind, { x: point.x - NODE_WIDTH / 2, y: point.y - 30 });
        }}
      >
        <ReactFlow<StepFlowNode, Edge>
          forceColorMode={resolvedTheme}
          nodes={displayNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onPaneClick={() => selectNode(null)}
          fitView
          // On small screens keep steps readable and let people pan, rather than shrinking everything.
          fitViewOptions={{ padding: 0.22, maxZoom: 1, ...(isMobile ? { minZoom: 0.5 } : {}) }}
          minZoom={0.25}
          maxZoom={1.75}
          snapToGrid
          snapGrid={[12, 12]}
          deleteKeyCode={["Backspace", "Delete"]}
          proOptions={{ hideAttribution: true }}
          aria-label="Workflow canvas"
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={18}
            size={1.2}
            color="var(--canvas-dot)"
          />
          <Controls showInteractive={false} position="bottom-right" />
          <FitOnResize padding={0.22} target={wrapperRef} />
          <Panel position="top-left" className="!m-3">
            <ChecksPanel
              blocking={blocking}
              warnings={warnings}
              open={checksOpen}
              onToggle={() => setChecksOpen((value) => !value)}
              onFocus={focusIssue}
            />
          </Panel>
          {nodes.length === 0 ? (
            <Panel position="top-center" className="!mt-24">
              <div className="max-w-sm rounded-xl border border-dashed border-border bg-card/90 p-6 text-center shadow-card backdrop-blur">
                <MousePointerClick className="mx-auto size-6 text-primary" aria-hidden="true" />
                <p className="mt-3 font-display text-sm font-bold">Start with an Input step</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Drag a step from the left panel onto the canvas, or tap “Add step”. Then connect
                  steps by dragging from one card’s right edge to the next.
                </p>
                <Button size="sm" className="mt-4" onClick={() => addStep("input")}>
                  <Plus /> Add an Input step
                </Button>
              </div>
            </Panel>
          ) : null}
        </ReactFlow>

        <div className="absolute bottom-4 left-4 z-10 flex gap-2 lg:hidden">
          <Button onClick={() => setPaletteOpen(true)} className="shadow-raised">
            <Plus /> Add step
          </Button>
        </div>
      </div>

      <aside
        className="hidden min-h-0 overflow-y-auto border-l border-border bg-card lg:block"
        aria-label="Step settings"
      >
        {inspector}
      </aside>

      <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[75dvh] overflow-y-auto rounded-t-2xl p-0 lg:hidden"
        >
          <SheetHeader className="px-5 pt-5">
            <SheetTitle>Add a step</SheetTitle>
            <SheetDescription>Choose what should happen next in your workflow.</SheetDescription>
          </SheetHeader>
          {palette}
        </SheetContent>
      </Sheet>
      <Sheet
        open={Boolean(selected) && isMobile}
        onOpenChange={(open) => {
          if (!open) selectNode(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-2xl p-0 lg:hidden"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Step settings</SheetTitle>
            <SheetDescription>Edit the selected step.</SheetDescription>
          </SheetHeader>
          {selected ? inspector : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Palette({ onAdd }: { onAdd: (kind: NodeKind) => void }) {
  return (
    <div className="p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        Steps
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Drag onto the canvas, or click to add.</p>
      <ul className="mt-3 space-y-2">
        {kinds.map((kind) => {
          const meta = kindMeta[kind];
          const Icon = meta.icon;
          return (
            <li key={kind}>
              <button
                type="button"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(DRAG_TYPE, kind);
                  event.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => onAdd(kind)}
                className="group flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 text-left shadow-card transition hover:-translate-y-px hover:border-primary/30 hover:shadow-raised"
              >
                <span className="sr-only">Add step: </span>
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    meta.tile,
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{nodeKindLabel[kind]}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {nodeKindHint[kind]}
                  </span>
                </span>
                <GripVertical
                  className="size-4 text-muted-foreground/50 group-hover:text-muted-foreground"
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 rounded-xl bg-subtle p-3 text-[11px] leading-4 text-muted-foreground ring-1 ring-border">
        <p className="font-semibold text-foreground">Tips</p>
        <ul className="mt-1.5 space-y-1">
          <li>Drag from a card’s right dot to connect it.</li>
          <li>Select a connection and press Delete to remove it.</li>
          <li>Scroll or pinch with the controls to zoom.</li>
        </ul>
      </div>
    </div>
  );
}

function ChecksPanel({
  blocking,
  warnings,
  open,
  onToggle,
  onFocus,
}: {
  blocking: WorkflowIssue[];
  warnings: WorkflowIssue[];
  open: boolean;
  onToggle: () => void;
  onFocus: (issue: WorkflowIssue) => void;
}) {
  const total = blocking.length + warnings.length;
  if (total === 0) {
    return (
      <div className="flex items-center gap-2 rounded-full border border-status-completed/25 bg-card px-3 py-1.5 text-xs font-semibold text-status-completed shadow-card">
        <CircleCheck className="size-3.5" aria-hidden="true" /> All steps connected
      </div>
    );
  }
  return (
    <div
      className="w-[min(320px,calc(100vw-48px))] rounded-xl border border-border bg-card shadow-raised"
      role="region"
      aria-label="Workflow checks"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold"
      >
        <TriangleAlert
          className={cn("size-4", blocking.length ? "text-status-failed" : "text-status-running")}
          aria-hidden="true"
        />
        {total === 1 ? "1 thing to check" : `${total} things to check`}
        <span className="ml-auto text-[11px] font-medium text-muted-foreground">
          {open ? "Hide" : "Show"}
        </span>
      </button>
      {open ? (
        <ul className="max-h-56 space-y-1 overflow-y-auto border-t border-border p-2">
          {[...blocking, ...warnings].map((issue) => (
            <li key={issue.id}>
              <button
                type="button"
                disabled={!issue.nodeId}
                onClick={() => onFocus(issue)}
                className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs leading-4 hover:bg-muted disabled:cursor-default disabled:hover:bg-transparent"
              >
                <span
                  className={cn(
                    "mt-1 size-1.5 shrink-0 rounded-full",
                    issue.severity === "error" ? "bg-status-failed" : "bg-status-running",
                  )}
                  aria-hidden="true"
                />
                <span>
                  <span className="sr-only">
                    {issue.severity === "error" ? "Must fix: " : "Warning: "}
                  </span>
                  {issue.message}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function WorkflowSettingsPanel({
  settings,
  setSettings,
  prompt,
  nodes,
}: {
  settings: WorkflowSettings;
  setSettings: (settings: WorkflowSettings) => void;
  prompt: string;
  nodes: StepFlowNode[];
}) {
  const agentSteps = nodes.filter((node) => node.data.step.kind === "agent").length;
  return (
    <div className="space-y-5 p-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Workflow settings
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Select a step on the canvas to edit it.
        </p>
      </div>
      {prompt ? (
        <div className="rounded-xl bg-subtle p-3 ring-1 ring-border">
          <p className="text-[11px] font-semibold text-muted-foreground">Made from your request</p>
          <p className="mt-1 text-sm leading-5">“{prompt}”</p>
        </div>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="turn-limit">Turn limit</Label>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Lower the turn limit"
            disabled={settings.turnLimit <= 1}
            onClick={() => setSettings({ turnLimit: Math.max(1, settings.turnLimit - 1) })}
          >
            −
          </Button>
          <Input
            id="turn-limit"
            type="number"
            min={1}
            max={20}
            inputMode="numeric"
            value={settings.turnLimit}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isFinite(value))
                setSettings({ turnLimit: Math.min(20, Math.max(1, Math.round(value))) });
            }}
            className="h-8 w-16 text-center tabular-nums"
            aria-describedby="turn-limit-help"
          />
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Raise the turn limit"
            disabled={settings.turnLimit >= 20}
            onClick={() => setSettings({ turnLimit: Math.min(20, settings.turnLimit + 1) })}
          >
            +
          </Button>
        </div>
        <p id="turn-limit-help" className="text-xs leading-5 text-muted-foreground">
          The message hub stops a run after this many agent turns, so agents can’t loop forever. A
          stopped run is never marked as successful.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-subtle p-3 ring-1 ring-border">
          <p className="font-display text-xl font-bold tabular-nums">{nodes.length}</p>
          <p className="text-[11px] text-muted-foreground">Steps</p>
        </div>
        <div className="rounded-xl bg-subtle p-3 ring-1 ring-border">
          <p className="font-display text-xl font-bold tabular-nums">{agentSteps}</p>
          <p className="text-[11px] text-muted-foreground">Agent steps</p>
        </div>
      </div>
    </div>
  );
}

function StepInspector({
  node,
  nodes,
  edges,
  agents,
  integrations,
  onChange,
  onRemove,
  onConnect,
  onDisconnect,
  onRenameEdge,
  onClose,
}: {
  node: StepFlowNode;
  nodes: StepFlowNode[];
  edges: Edge[];
  agents: Agent[];
  integrations: Integration[];
  onChange: (patch: Partial<WorkflowNode>) => void;
  onRemove: () => void;
  onConnect: (targetId: string) => void;
  onDisconnect: (edgeId: string) => void;
  onRenameEdge: (edgeId: string, label: string) => void;
  onClose: () => void;
}) {
  const step = node.data.step;
  const meta = kindMeta[step.kind];
  const Icon = meta.icon;
  const agent = agents.find((item) => item.id === step.agentId);
  const integration = integrations.find((item) => item.id === step.integrationId);
  const titleOf = (id: string) =>
    nodes.find((item) => item.id === id)?.data.step.title ?? "Unknown step";
  const outgoing = edges.filter((edge) => edge.source === node.id);
  const incoming = edges.filter((edge) => edge.target === node.id);
  const connectable = nodes.filter(
    (item) =>
      item.id !== node.id &&
      item.data.step.kind !== "input" &&
      !outgoing.some((edge) => edge.target === item.id),
  );
  const fieldId = (name: string) => `step-${node.id}-${name}`;

  return (
    <div className="flex flex-col">
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <span
          className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", meta.tile)}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn("text-[11px] font-bold uppercase tracking-[0.08em]", meta.label)}>
            {nodeKindLabel[step.kind]} step
          </p>
          <p className="truncate text-sm font-semibold">{step.title}</p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Close step settings" onClick={onClose}>
          <X />
        </Button>
      </div>

      <div className="space-y-4 px-5 py-4">
        <div className="space-y-1.5">
          <Label htmlFor={fieldId("title")}>Step name</Label>
          <Input
            id={fieldId("title")}
            value={step.title}
            maxLength={60}
            onChange={(event) => onChange({ title: event.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={fieldId("description")}>What happens here?</Label>
          <Textarea
            id={fieldId("description")}
            value={step.description}
            maxLength={140}
            rows={2}
            onChange={(event) => onChange({ description: event.target.value })}
            className="min-h-16 resize-none"
          />
        </div>

        {step.kind === "input" ? (
          <p className="rounded-xl bg-subtle p-3 text-xs leading-5 text-muted-foreground ring-1 ring-border">
            When you run the workflow, the text you type starts here and is passed to the next step.
          </p>
        ) : null}
        {step.kind === "output" ? (
          <p className="rounded-xl bg-subtle p-3 text-xs leading-5 text-muted-foreground ring-1 ring-border">
            A run only counts as successful when the work reaches an Output step.
          </p>
        ) : null}

        {step.kind === "agent" ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor={fieldId("agent")}>Agent</Label>
              <Select value={step.agentId ?? ""} onValueChange={(agentId) => onChange({ agentId })}>
                <SelectTrigger id={fieldId("agent")} className="h-auto min-h-10 py-1.5">
                  <SelectValue placeholder="Choose an agent" />
                </SelectTrigger>
                <SelectContent>
                  {agents.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      <span className="flex items-center gap-2">
                        <AgentAvatar name={item.name} color={item.color} size="xs" />
                        <span>
                          {item.name}
                          <span className="ml-1.5 text-xs text-muted-foreground">{item.role}</span>
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {agent ? (
              <div className="rounded-xl bg-subtle p-3 text-xs ring-1 ring-border">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Model</span>
                  <span className="font-semibold">{modelName(agent.modelId)}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Status</span>
                  <span
                    className={cn(
                      "font-semibold",
                      agent.active ? "text-status-completed" : "text-status-running",
                    )}
                  >
                    {agent.active ? "Active" : "Paused"}
                  </span>
                </div>
                <Link
                  to="/agents"
                  className="mt-2.5 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Edit this agent <ExternalLink className="size-3" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor={fieldId("instructions")}>Extra instructions for this step</Label>
              <Textarea
                id={fieldId("instructions")}
                value={step.instructions ?? ""}
                maxLength={400}
                rows={3}
                placeholder="Optional — e.g. “Keep it under 200 words.”"
                onChange={(event) => onChange({ instructions: event.target.value })}
              />
            </div>
          </>
        ) : null}

        {step.kind === "tool" ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor={fieldId("app")}>App</Label>
              <Select
                value={step.integrationId ?? ""}
                onValueChange={(integrationId) => {
                  const next = integrations.find((item) => item.id === integrationId);
                  onChange({
                    integrationId,
                    ...(next?.actions[0] ? { action: next.actions[0] } : {}),
                  });
                }}
              >
                <SelectTrigger id={fieldId("app")}>
                  <SelectValue placeholder="Choose an app" />
                </SelectTrigger>
                <SelectContent>
                  {integrations.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      <span className="flex items-center gap-2">
                        <IntegrationLogo brand={item.brand} size="sm" />
                        {item.name}
                        {!item.connected ? (
                          <span className="text-xs text-muted-foreground">· not connected</span>
                        ) : null}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {integration ? (
              <div className="space-y-1.5">
                <Label htmlFor={fieldId("action")}>Action</Label>
                <Select value={step.action ?? ""} onValueChange={(action) => onChange({ action })}>
                  <SelectTrigger id={fieldId("action")}>
                    <SelectValue placeholder="Choose an action" />
                  </SelectTrigger>
                  <SelectContent>
                    {integration.actions.map((action) => (
                      <SelectItem key={action} value={action}>
                        {action}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            {integration && !integration.connected ? (
              <div className="rounded-xl border border-status-failed/25 bg-status-failed/6 p-3 text-xs leading-5">
                <p className="font-semibold text-status-failed">
                  {integration.name} isn’t connected
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  This step will fail until you connect it.
                </p>
                <Link
                  to="/integrations"
                  className="mt-1.5 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Open Integrations <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </>
        ) : null}

        {step.kind === "condition" ? (
          <div className="space-y-1.5">
            <Label htmlFor={fieldId("rule")}>Rule to check</Label>
            <Textarea
              id={fieldId("rule")}
              value={step.rule ?? ""}
              maxLength={160}
              rows={2}
              placeholder="e.g. The message mentions a refund"
              onChange={(event) => onChange({ rule: event.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Name each path below so it’s clear where work goes.
            </p>
          </div>
        ) : null}
      </div>

      <div className="space-y-3 border-t border-border px-5 py-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold">
          <Link2 className="size-3.5 text-muted-foreground" aria-hidden="true" /> Connections
        </p>
        {incoming.length ? (
          <ul className="space-y-1 text-xs text-muted-foreground">
            {incoming.map((edge) => (
              <li key={edge.id} className="flex items-center gap-1.5">
                From <span className="font-medium text-foreground">{titleOf(edge.source)}</span>
              </li>
            ))}
          </ul>
        ) : step.kind !== "input" ? (
          <p className="text-xs text-status-running">Nothing leads into this step yet.</p>
        ) : null}
        {outgoing.length ? (
          <ul className="space-y-1.5">
            {outgoing.map((edge) => (
              <li
                key={edge.id}
                className="flex items-center gap-2 rounded-lg bg-subtle px-2.5 py-1.5 ring-1 ring-border"
              >
                <ArrowRight
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {titleOf(edge.target)}
                </span>
                {step.kind === "condition" ? (
                  <Input
                    aria-label={`Path name to ${titleOf(edge.target)}`}
                    value={typeof edge.label === "string" ? edge.label : ""}
                    placeholder="Path name"
                    maxLength={24}
                    onChange={(event) => onRenameEdge(edge.id, event.target.value)}
                    className="h-7 w-28 text-xs"
                  />
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-7"
                  aria-label={`Disconnect from ${titleOf(edge.target)}`}
                  onClick={() => onDisconnect(edge.id)}
                >
                  <Unlink className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {step.kind !== "output" && connectable.length ? (
          <Select value="" onValueChange={onConnect}>
            <SelectTrigger aria-label="Connect this step to another step" className="h-8 text-xs">
              <SelectValue placeholder="Connect to another step…" />
            </SelectTrigger>
            <SelectContent>
              {connectable.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.data.step.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      <div className="border-t border-border px-5 py-4">
        <Button
          variant="outline"
          className="w-full text-destructive hover:text-destructive"
          onClick={onRemove}
        >
          <Trash2 /> Delete this step
        </Button>
      </div>
    </div>
  );
}
