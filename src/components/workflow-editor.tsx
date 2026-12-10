import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AlertTriangle, ArrowLeft, Bot, Check, ChevronDown, CirclePlay, Clock3, FileText, GitBranch, Layers, LoaderCircle, MessageSquareText, Plus, Save, Sparkles, Square, Trash2, Wrench, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";

import { AppShell, PageHeading } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDemo } from "@/lib/demo-context";
import { makeVersion, type NodeKind, type RunRecord, type RunStep, type WorkflowEdge, type WorkflowNode, type WorkflowRecord, type WorkflowVersion } from "@/lib/demo-data";
import { buildSimulationActions, createSimulationOutput, nodeKindLabels, validateWorkflowGraph } from "@/lib/workflow-logic";

type CanvasData = {
  kind: NodeKind;
  title: string;
  description: string;
  agentId?: string;
  model?: string;
  instructions?: string;
};
type CanvasNode = Node<CanvasData, "step">;

const kindStyles: Record<NodeKind, { marker: string; icon: typeof FileText }> = {
  input: { marker: "bg-node-input", icon: FileText },
  agent: { marker: "bg-node-agent", icon: Bot },
  tool: { marker: "bg-node-tool", icon: Wrench },
  condition: { marker: "bg-node-condition", icon: GitBranch },
  output: { marker: "bg-node-output", icon: Sparkles },
};

function toCanvasNode(node: WorkflowNode): CanvasNode {
  return {
    id: node.id,
    type: "step",
    position: node.position,
    data: {
      kind: node.type,
      title: node.title,
      description: node.description,
      ...(node.agentId ? { agentId: node.agentId } : {}),
      ...(node.model ? { model: node.model } : {}),
      ...(node.instructions ? { instructions: node.instructions } : {}),
    },
  };
}

function toRecordNode(node: CanvasNode): WorkflowNode {
  return {
    id: node.id,
    type: node.data.kind,
    title: node.data.title,
    description: node.data.description,
    position: { x: node.position.x, y: node.position.y },
    ...(node.data.agentId ? { agentId: node.data.agentId } : {}),
    ...(node.data.model ? { model: node.data.model } : {}),
    ...(node.data.instructions ? { instructions: node.data.instructions } : {}),
  };
}

function WorkflowCanvasNode({ data, selected }: NodeProps<CanvasNode>) {
  const style = kindStyles[data.kind];
  const Icon = style.icon;
  return (
    <div className={`w-[220px] overflow-hidden rounded-md border bg-card shadow-sm ${selected ? "border-primary ring-2 ring-primary/15" : "border-border"}`}>
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !border-2 !border-background !bg-primary" />
      <div className="flex items-center gap-2.5 border-b border-border px-3 py-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${style.marker}/15`}><Icon className={`h-4 w-4 text-foreground`} /></span>
        <div className="min-w-0 flex-1"><p className="text-[9px] font-bold uppercase text-muted-foreground">{nodeKindLabels[data.kind]}</p><p className="truncate text-xs font-semibold text-foreground">{data.title}</p></div>
      </div>
      <p className="min-h-10 px-3 py-2 text-[10px] leading-4 text-muted-foreground">{data.description || "Add a short description"}</p>
      {data.kind === "agent" && data.model ? <div className="border-t border-border px-3 py-1.5 text-[9px] text-muted-foreground">{data.model}</div> : null}
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !border-2 !border-background !bg-primary" />
    </div>
  );
}

const nodeTypes: NodeTypes = { step: WorkflowCanvasNode };
const nodeKinds: NodeKind[] = ["input", "agent", "tool", "condition", "output"];

function serialize(name: string, nodes: CanvasNode[], edges: Edge[]) {
  return JSON.stringify({ name, nodes: nodes.map(toRecordNode), edges: edges.map(({ id, source, target }) => ({ id, source, target })) });
}

function readableTime(value: string) {
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(new Date(value));
}

function delayWithSignal(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, milliseconds);
    signal.addEventListener("abort", () => { window.clearTimeout(timer); resolve(); }, { once: true });
  });
}

function RunPanel({ workflow, nodes }: { workflow: WorkflowRecord; nodes: WorkflowNode[] }) {
  const { agents, integrations, addRun } = useDemo();
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<RunRecord["status"] | "Waiting" | "Running">("Waiting");
  const [steps, setSteps] = useState<RunStep[]>([]);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function startRun() {
    if (input.trim().length < 3) {
      setError("Add a little more detail before starting the run.");
      return;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    const startedAt = new Date();
    const actions = buildSimulationActions({ ...workflow, nodes }, input, integrations, agents);
    const entries: RunStep[] = actions.map((action) => ({
      id: action.id,
      title: action.title,
      agentName: action.agentName,
      status: "Waiting",
      message: action.message,
      timestamp: readableTime(startedAt.toISOString()),
      eventKind: action.eventKind,
      ...(action.error ? { error: action.error } : {}),
    }));
    setSteps(entries);
    setStatus("Running");
    setError("");
    setOutput("");

    const finish = (runStatus: "Completed" | "Failed" | "Stopped", finalSteps: RunStep[]) => {
      const result = createSimulationOutput(workflow, input, runStatus);
      setSteps(finalSteps);
      setStatus(runStatus);
      setOutput(result);
      addRun({
        workflowId: workflow.id,
        workflowName: workflow.name,
        startedAt: startedAt.toISOString(),
        duration: `${Math.max(0.1, (Date.now() - startedAt.getTime()) / 1000).toFixed(1)} sec`,
        status: runStatus,
        steps: finalSteps,
        output: result,
      });
    };

    for (let index = 0; index < actions.length; index += 1) {
      if (controller.signal.aborted) {
        const stopped = entries.map((step, stepIndex) => ({ ...step, status: stepIndex < index ? step.status : stepIndex === index ? "Stopped" as const : "Waiting" as const }));
        finish("Stopped", stopped);
        return;
      }
      const action = actions[index];
      if (!action) continue;
      entries[index] = { ...entries[index], status: "Running", timestamp: readableTime(new Date().toISOString()) };
      setSteps([...entries]);
      await delayWithSignal(720, controller.signal);
      if (controller.signal.aborted) {
        entries[index] = { ...entries[index], status: "Stopped", timestamp: readableTime(new Date().toISOString()) };
        const stopped = entries.map((step, stepIndex) => ({ ...step, status: stepIndex < index ? step.status : stepIndex === index ? "Stopped" as const : "Waiting" as const }));
        finish("Stopped", stopped);
        return;
      }
      if (action.error) {
        entries[index] = { ...entries[index], status: "Failed", timestamp: readableTime(new Date().toISOString()) };
        finish("Failed", [...entries]);
        return;
      }
      entries[index] = { ...entries[index], status: "Completed", timestamp: readableTime(new Date().toISOString()) };
      setSteps([...entries]);
    }
    finish("Completed", [...entries]);
  }

  const isRunning = status === "Running";
  const statusColor = status === "Completed" ? "text-status-completed" : status === "Failed" ? "text-status-failed" : status === "Stopped" ? "text-muted-foreground" : isRunning ? "text-status-running" : "text-muted-foreground";
  return (
    <section className="mx-auto max-w-5xl px-4 py-6 sm:px-7 sm:py-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <div className="mb-5"><p className="text-xs font-semibold text-primary">Run this workflow</p><h2 className="mt-1 font-display text-2xl font-bold">Give it a test input.</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">This run uses sample data only. No real app or AI service is contacted.</p></div>
          <label htmlFor="run-input" className="mb-2 block text-sm font-semibold">What should the agents work on?</label>
          <Textarea id="run-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Describe a task or paste a short example…" disabled={isRunning} className="min-h-36 resize-y bg-card" />
          {error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => void startRun()} disabled={isRunning}><CirclePlay /> {isRunning ? "Run in progress" : "Start run"}</Button>
            {isRunning ? <Button variant="outline" onClick={() => controllerRef.current?.abort()}><Square /> Stop run</Button> : null}
          </div>
          {status !== "Waiting" ? <p className={`mt-4 inline-flex items-center gap-2 text-xs font-semibold ${statusColor}`} aria-live="polite">{isRunning ? <LoaderCircle className="h-4 w-4 animate-spin" /> : status === "Completed" ? <Check className="h-4 w-4" /> : status === "Failed" ? <AlertTriangle className="h-4 w-4" /> : <Square className="h-3 w-3" />}{status}</p> : null}
        </div>
        <div className="min-w-0 border-l border-border pl-0 lg:pl-7">
          <div className="flex items-center justify-between border-b border-border pb-3"><div><h3 className="font-display text-base font-bold">Run activity</h3><p className="mt-1 text-xs text-muted-foreground">Agent notes and sample tool calls, in order</p></div><MessageSquareText className="h-4 w-4 text-primary" /></div>
          {steps.length === 0 ? <div className="flex min-h-44 items-center justify-center text-center text-sm text-muted-foreground"><p>Activity will appear here after you start a run.</p></div> : <ol className="mt-4 space-y-3" aria-live="polite">{steps.map((step) => <li key={step.id} className={`border-l-2 pl-4 ${step.status === "Failed" ? "border-status-failed" : step.status === "Completed" ? "border-status-completed" : step.status === "Running" ? "border-status-running" : "border-border"}`}><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold">{step.title}</p><span className="text-[10px] text-muted-foreground">{step.timestamp}</span></div><p className="mt-1 text-[10px] text-muted-foreground">{step.agentName} · {step.status}</p><p className="mt-2 text-xs leading-5 text-foreground">{step.message}</p>{step.error ? <p className="mt-2 rounded-sm bg-status-failed/10 p-2 text-xs text-status-failed">{step.error}</p> : null}</li>)}</ol>}
          {output ? <div className="mt-6 border-t border-border pt-5"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-node-coral" /><h3 className="font-display text-base font-bold">Final result</h3></div><pre className="mt-3 whitespace-pre-wrap rounded-md border border-border bg-card p-4 font-sans text-xs leading-6">{output}</pre></div> : null}
        </div>
      </div>
    </section>
  );
}

function StepInspector({ node, agents, onChange, onDelete }: { node: CanvasNode; agents: ReturnType<typeof useDemo>["agents"]; onChange: (patch: Partial<CanvasData>) => void; onDelete: () => void }) {
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between border-b border-border pb-3"><div><p className="text-[10px] font-bold uppercase text-muted-foreground">{nodeKindLabels[node.data.kind]} settings</p><p className="mt-1 text-sm font-semibold">Edit this step</p></div><Button variant="ghost" size="icon" aria-label="Delete selected step" title="Delete step" onClick={onDelete}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>
      <div className="space-y-1.5"><label htmlFor="step-title" className="text-xs font-semibold">Step name</label><Input id="step-title" value={node.data.title} onChange={(event) => onChange({ title: event.target.value })} /></div>
      <div className="space-y-1.5"><label htmlFor="step-description" className="text-xs font-semibold">What happens here?</label><Textarea id="step-description" value={node.data.description} onChange={(event) => onChange({ description: event.target.value })} className="min-h-20" /></div>
      {node.data.kind === "agent" ? <>
        <div className="space-y-1.5"><label htmlFor="step-agent" className="text-xs font-semibold">Assigned agent</label><Select value={node.data.agentId ?? ""} onValueChange={(agentId) => { const agent = agents.find((item) => item.id === agentId); onChange({ agentId, ...(agent ? { model: agent.model } : {}) }); }}><SelectTrigger id="step-agent"><SelectValue placeholder="Choose an agent" /></SelectTrigger><SelectContent>{agents.map((agent) => <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><label htmlFor="step-model" className="text-xs font-semibold">Model</label><Select value={node.data.model ?? "Claude 3.7 Sonnet"} onValueChange={(model) => onChange({ model })}><SelectTrigger id="step-model"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Claude 3.7 Sonnet">Claude 3.7 Sonnet</SelectItem><SelectItem value="GPT-4o mini">GPT-4o mini</SelectItem><SelectItem value="Gemini 2.5 Flash">Gemini 2.5 Flash</SelectItem></SelectContent></Select></div>
        <div className="space-y-1.5"><label htmlFor="step-instructions" className="text-xs font-semibold">Instructions for this step</label><Textarea id="step-instructions" value={node.data.instructions ?? ""} onChange={(event) => onChange({ instructions: event.target.value })} placeholder="Optional extra guidance" className="min-h-24" /></div>
      </> : null}
      {node.data.kind === "tool" ? <p className="rounded-sm bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">Tool steps use the simulated connections in Integrations. A missing connection appears as a clear run error.</p> : null}
    </div>
  );
}

function VersionPanel({ workflow, currentNodes, currentEdges, onRestore }: { workflow: WorkflowRecord; currentNodes: WorkflowNode[]; currentEdges: WorkflowEdge[]; onRestore: (version: WorkflowVersion) => void }) {
  const versions = workflow.versions;
  const [selectedId, setSelectedId] = useState(versions[0]?.id ?? "");
  const selected = versions.find((version) => version.id === selectedId) ?? versions[0];
  if (versions.length === 0 || !selected) {
    return <div className="mx-auto max-w-3xl px-5 py-16 text-center"><Layers className="mx-auto h-8 w-8 text-muted-foreground" /><h2 className="mt-4 font-display text-lg font-bold">No saved versions yet</h2><p className="mt-2 text-sm text-muted-foreground">Save a workflow change to create its first revision.</p></div>;
  }
  const previous = selected.nodes.map((node) => node.title).join(" → ");
  const current = currentNodes.map((node) => node.title).join(" → ");
  const same = previous === current && selected.edges.length === currentEdges.length;
  return (
    <section className="mx-auto max-w-5xl px-4 py-7 sm:px-7">
      <div className="mb-6"><p className="text-xs font-semibold text-primary">Version history</p><h2 className="mt-1 font-display text-2xl font-bold">Compare and restore.</h2><p className="mt-2 text-sm text-muted-foreground">Review saved workflow snapshots. Restoring changes the current draft; save it to keep a new revision.</p></div>
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="divide-y divide-border border-y border-border">{versions.map((version) => <button key={version.id} type="button" onClick={() => setSelectedId(version.id)} className={`flex w-full items-start gap-3 px-3 py-3 text-left transition hover:bg-muted/40 ${selected.id === version.id ? "bg-primary/5" : ""}`}><span className={`mt-1 h-2.5 w-2.5 rounded-full ${selected.id === version.id ? "bg-primary" : "bg-muted-foreground/30"}`} /><span><span className="block text-xs font-semibold">{version.name}</span><span className="mt-1 block text-[10px] text-muted-foreground">{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(version.createdAt))}</span><span className="mt-1 block text-[10px] text-muted-foreground">{version.note}</span></span></button>)}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4"><div><h3 className="font-display text-base font-bold">{selected.name}</h3><p className="mt-1 text-xs text-muted-foreground">{same ? "No step changes from this version" : "Differences from the selected version"}</p></div><Button onClick={() => onRestore(selected)}><Layers /> Restore version</Button></div>
          <div className="mt-5 grid gap-4 md:grid-cols-2"><div className="border border-border bg-card p-4"><p className="text-[10px] font-bold uppercase text-muted-foreground">Selected version · {selected.nodes.length} steps</p><p className="mt-3 text-sm leading-6">{previous || "No steps"}</p><p className="mt-3 text-xs text-muted-foreground">{selected.edges.length} connections</p></div><div className="border border-border bg-card p-4"><p className="text-[10px] font-bold uppercase text-muted-foreground">Current draft · {currentNodes.length} steps</p><p className="mt-3 text-sm leading-6">{current || "No steps"}</p><p className="mt-3 text-xs text-muted-foreground">{currentEdges.length} connections</p></div></div>
        </div>
      </div>
    </section>
  );
}

export function WorkflowEditor({ workflow }: { workflow: WorkflowRecord }) {
  const { agents, updateWorkflow } = useDemo();
  const [nodes, setNodes] = useState<CanvasNode[]>(() => workflow.nodes.map(toCanvasNode));
  const [edges, setEdges] = useState<Edge[]>(() => workflow.edges.map((edge) => ({ ...edge, markerEnd: { type: "arrowclosed" as const } })));
  const [name, setName] = useState(workflow.name);
  const [savedSnapshot, setSavedSnapshot] = useState(() => serialize(workflow.name, workflow.nodes.map(toCanvasNode), workflow.edges as Edge[]));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [tab, setTab] = useState("build");
  const generatedId = useRef(0);
  const selectedNode = nodes.find((node) => node.id === selectedId);
  const recordNodes = useMemo(() => nodes.map(toRecordNode), [nodes]);
  const recordEdges = useMemo(() => edges.map(({ id, source, target }) => ({ id, source, target })), [edges]);
  const dirty = serialize(name, nodes, edges) !== savedSnapshot;
  const issues = useMemo(() => validateWorkflowGraph(recordNodes, recordEdges), [recordNodes, recordEdges]);

  useEffect(() => {
    const nextNodes = workflow.nodes.map(toCanvasNode);
    const nextEdges = workflow.edges.map((edge) => ({ ...edge, markerEnd: { type: "arrowclosed" as const } }));
    setNodes(nextNodes);
    setEdges(nextEdges);
    setName(workflow.name);
    setSavedSnapshot(serialize(workflow.name, nextNodes, nextEdges));
  }, [workflow.id, workflow.name, workflow.nodes, workflow.edges]);

  function addNode(kind: NodeKind) {
    generatedId.current += 1;
    const id = `${kind}-${Date.now().toString(36)}-${generatedId.current}`;
    const x = nodes.length ? Math.max(...nodes.map((node) => node.position.x)) + 280 : 120;
    const labels: Record<NodeKind, { title: string; description: string }> = {
      input: { title: "New input", description: "Information to begin with" },
      agent: { title: "New agent", description: "A helper for one part of the task" },
      tool: { title: "New tool", description: "A simulated app action" },
      condition: { title: "Choose a path", description: "Decide what should happen next" },
      output: { title: "Final result", description: "The result to review" },
    };
    const node = toCanvasNode({ id, type: kind, ...labels[kind], position: { x, y: 120 } });
    setNodes((current) => [...current, node]);
    setSelectedId(id);
    setPaletteOpen(false);
    setInspectorOpen(true);
  }

  function updateSelected(patch: Partial<CanvasData>) {
    if (!selectedId) return;
    setNodes((current) => current.map((node) => node.id === selectedId ? { ...node, data: { ...node.data, ...patch } } : node));
  }

  function deleteSelected() {
    if (!selectedId) return;
    setNodes((current) => current.filter((node) => node.id !== selectedId));
    setEdges((current) => current.filter((edge) => edge.source !== selectedId && edge.target !== selectedId));
    setSelectedId(null);
    setInspectorOpen(false);
  }

  function saveWorkflow() {
    if (!dirty) return;
    const nextRecord = { ...workflow, name: name.trim() || "Untitled workflow", nodes: recordNodes, edges: recordEdges };
    const revision = makeVersion(nextRecord, "Saved workflow changes");
    updateWorkflow(workflow.id, {
      name: nextRecord.name,
      nodes: recordNodes,
      edges: recordEdges,
      status: issues.length ? "Needs attention" : recordNodes.length ? "Ready" : "Draft",
      versions: [revision, ...workflow.versions],
    });
    setName(nextRecord.name);
    setSavedSnapshot(serialize(nextRecord.name, nodes, edges));
  }

  function restoreVersion(version: WorkflowVersion) {
    const currentSnapshot = makeVersion(workflow, "Saved before restoring a prior version");
    updateWorkflow(workflow.id, {
      nodes: version.nodes.map((node) => ({ ...node, position: { ...node.position } })),
      edges: version.edges.map((edge) => ({ ...edge })),
      status: "Ready",
      versions: [currentSnapshot, ...workflow.versions],
    });
    setTab("build");
  }

  const liveWorkflow = { ...workflow, name: name.trim() || workflow.name };
  const kinds = nodeKinds;
  return (
    <AppShell>
      <div className="border-b border-border bg-background px-4 py-4 sm:px-7">
        <div className="mx-auto max-w-[1600px]">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="ghost" size="icon" asChild aria-label="Back to dashboard" title="Back to dashboard"><Link to="/dashboard"><ArrowLeft /></Link></Button>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Input value={name} onChange={(event) => setName(event.target.value)} aria-label="Workflow name" className="h-9 max-w-[min(100%,420px)] border-transparent bg-transparent px-2 font-display text-lg font-bold shadow-none focus-visible:border-input focus-visible:bg-card"/><span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${dirty ? "text-status-running" : "text-status-completed"}`} aria-live="polite">{dirty ? <Clock3 className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}{dirty ? "Unsaved changes" : "Saved"}</span></div><p className="mt-1 truncate text-xs text-muted-foreground">{workflow.prompt || "Created from a template"}</p></div>
            {tab === "build" ? <><Button variant="outline" onClick={() => setPaletteOpen(true)} className="lg:hidden"><Plus /> Add step</Button><Button onClick={saveWorkflow} disabled={!dirty}><Save /> Save</Button></> : null}
          </div>
          <Tabs value={tab} onValueChange={setTab} className="mt-4">
            <TabsList className="grid h-10 w-full max-w-[440px] grid-cols-3 rounded-md bg-muted/60">
              <TabsTrigger value="build" className="gap-2"><Layers className="h-4 w-4" /><span>Build</span></TabsTrigger>
              <TabsTrigger value="run" className="gap-2"><CirclePlay className="h-4 w-4" /><span>Run</span></TabsTrigger>
              <TabsTrigger value="versions" className="gap-2"><Clock3 className="h-4 w-4" /><span>Versions</span></TabsTrigger>
            </TabsList>
            <TabsContent value="build" className="mt-4 focus-visible:outline-none">
              <div className="grid min-h-[480px] gap-3 lg:grid-cols-[168px_minmax(0,1fr)_276px]">
                <aside className="hidden border-r border-border pr-3 lg:block"><p className="mb-3 text-[10px] font-bold uppercase text-muted-foreground">Add a step</p><div className="space-y-1">{kinds.map((kind) => { const Icon = kindStyles[kind].icon; return <Button key={kind} variant="ghost" className="h-10 w-full justify-start gap-2 px-2 text-xs" onClick={() => addNode(kind)}><span className={`flex h-7 w-7 items-center justify-center rounded-md ${kindStyles[kind].marker}/15`}><Icon className="h-3.5 w-3.5" /></span>{nodeKindLabels[kind]}<Plus className="ml-auto h-3 w-3 text-muted-foreground" /></Button>; })}</div><div className="mt-5 border-t border-border pt-4"><p className="mb-2 text-[10px] font-bold uppercase text-muted-foreground">Workflow checks</p>{issues.length === 0 ? <p className="flex items-center gap-2 text-xs text-status-completed"><Check className="h-3.5 w-3.5" />All steps connected</p> : <ul className="space-y-2">{issues.slice(0, 3).map((issue, index) => <li key={`${issue.code}-${index}`} className="flex items-start gap-2 text-[10px] leading-4 text-status-running"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{issue.message}</li>)}</ul>}</div></aside>
                <div className="relative min-w-0 overflow-hidden rounded-md border border-border bg-muted/20">
                  <div className="flex min-h-11 items-center justify-between gap-2 border-b border-border bg-card px-3"><p className="text-xs font-semibold">Workflow canvas <span className="ml-1 font-normal text-muted-foreground">{nodes.length} steps</span></p><span className="text-[10px] text-muted-foreground">Select a step to edit</span></div>
                  <div className="h-[min(62vh,680px)] min-h-[420px] w-full">
                    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={(changes) => { setNodes((current) => applyNodeChanges<CanvasNode>(changes, current)); const removed = new Set(changes.filter((change) => change.type === "remove").map((change) => change.id)); if (removed.size) setEdges((current) => current.filter((edge) => !removed.has(edge.source) && !removed.has(edge.target))); }} onEdgesChange={(changes) => setEdges((current) => applyEdgeChanges(changes, current))} onConnect={(connection: Connection) => { if (!connection.source || !connection.target) return; setEdges((current) => addEdge({ ...connection, id: `edge-${Date.now().toString(36)}`, markerEnd: { type: "arrowclosed" } }, current)); }} onNodeClick={(_, node) => { setSelectedId(node.id); setInspectorOpen(true); }} onPaneClick={() => { setSelectedId(null); setInspectorOpen(false); }} fitView fitViewOptions={{ padding: 0.18 }} deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: true }}>
                      <Background color="var(--color-border)" gap={20} size={1} /><Controls position="bottom-right" showInteractive={false} />
                    </ReactFlow>
                  </div>
                </div>
                <aside className="hidden border-l border-border lg:block">{selectedNode ? <StepInspector node={selectedNode} agents={agents} onChange={updateSelected} onDelete={deleteSelected} /> : <div className="p-5 text-center"><span className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-muted"><ChevronDown className="h-4 w-4 text-muted-foreground" /></span><p className="mt-3 text-sm font-semibold">Select a step</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Its settings will appear here.</p></div>}</aside>
              </div>
            </TabsContent>
            <TabsContent value="run" className="mt-0 rounded-md border border-border bg-background focus-visible:outline-none"><RunPanel workflow={liveWorkflow} nodes={recordNodes} /></TabsContent>
            <TabsContent value="versions" className="mt-0 rounded-md border border-border bg-background focus-visible:outline-none"><VersionPanel workflow={workflow} currentNodes={recordNodes} currentEdges={recordEdges} onRestore={restoreVersion} /></TabsContent>
          </Tabs>
        </div>
      </div>
      <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}><SheetContent side="bottom" className="max-h-[70vh] overflow-y-auto rounded-t-lg"><SheetHeader><SheetTitle>Add a step</SheetTitle><SheetDescription>Choose what should happen in your workflow.</SheetDescription></SheetHeader><div className="grid grid-cols-2 gap-2 py-5 sm:grid-cols-3">{kinds.map((kind) => { const Icon = kindStyles[kind].icon; return <Button key={kind} variant="outline" className="h-14 justify-start" onClick={() => addNode(kind)}><Icon />{nodeKindLabels[kind]}</Button>; })}</div></SheetContent></Sheet>
      <Sheet open={inspectorOpen && Boolean(selectedNode)} onOpenChange={setInspectorOpen}><SheetContent side="bottom" className="max-h-[82vh] overflow-y-auto rounded-t-lg"><SheetHeader><SheetTitle>{selectedNode ? `${nodeKindLabels[selectedNode.data.kind]} settings` : "Step settings"}</SheetTitle><SheetDescription>Changes are saved with the workflow.</SheetDescription></SheetHeader>{selectedNode ? <StepInspector node={selectedNode} agents={agents} onChange={updateSelected} onDelete={deleteSelected} /> : null}</SheetContent></Sheet>
    </AppShell>
  );
}

export function WorkflowPage({ workflowId }: { workflowId: string }) {
  const { workflows } = useDemo();
  const workflow = workflows.find((item) => item.id === workflowId);
  if (!workflow) return <AppShell><div className="mx-auto max-w-3xl px-5 py-10"><PageHeading eyebrow="Workflow" title="We couldn’t find that workflow." description="It may have been removed or the demo was reset." /><Button className="mt-6" asChild><Link to="/dashboard"><ArrowLeft /> Back to dashboard</Link></Button></div></AppShell>;
  return <WorkflowEditor key={workflow.id} workflow={workflow} />;
}