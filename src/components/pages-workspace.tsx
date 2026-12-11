import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowDownRight, ArrowRight, Bot, Check, ChevronRight, Clock3, FileText, MoreHorizontal, PlugZap, Plus, Search, Sparkles, Workflow, X } from "lucide-react";

import { AppShell, PageHeading } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDemo } from "@/lib/demo-context";
import { templateRecords, type AgentRecord, type RunRecord, type WorkflowRecord } from "@/lib/demo-data";

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function StatusMark({ status }: { status: "Ready" | "Draft" | "Needs attention" | "Waiting" | "Running" | "Completed" | "Failed" | "Stopped" }) {
  const isComplete = status === "Ready" || status === "Completed";
  const isFailed = status === "Failed" || status === "Needs attention";
  const Icon = isComplete ? Check : isFailed ? X : status === "Running" ? Sparkles : Clock3;
  const token = isComplete ? "status-completed" : isFailed ? "status-failed" : status === "Running" ? "status-running" : "status-waiting";
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-${token}/10 px-2.5 py-1 text-[10px] font-semibold text-${token}`}><Icon className={`h-3 w-3 ${status === "Running" ? "animate-pulse" : ""}`} />{status}</span>;
}

export function DashboardPage() {
  const { workflows, ready, deleteWorkflow, updateWorkflow } = useDemo();
  const navigate = useNavigate();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  function startRename(workflow: WorkflowRecord) {
    setRenaming(workflow.id);
    setNewName(workflow.name);
  }

  function submitRename(id: string) {
    if (newName.trim()) updateWorkflow(id, { name: newName.trim() });
    setRenaming(null);
  }

  return <AppShell><div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
    <PageHeading eyebrow="Your workspace" title="Good work starts here." description="Keep your workflows close and pick up right where you left off." action={<Button asChild><Link to="/new"><Plus /> Create workflow</Link></Button>} />
    <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      <div className="border-l-2 border-primary px-4 py-1"><p className="text-[11px] font-medium text-muted-foreground">Your workflows</p><p className="mt-1 font-display text-2xl font-bold">{ready ? workflows.length.toString().padStart(2, "0") : "—"}</p></div>
      <div className="border-l-2 border-node-tool px-4 py-1"><p className="text-[11px] font-medium text-muted-foreground">Ready to run</p><p className="mt-1 font-display text-2xl font-bold">{ready ? workflows.filter((workflow) => workflow.status === "Ready").length.toString().padStart(2, "0") : "—"}</p></div>
      <div className="col-span-2 border-l-2 border-node-coral px-4 py-1 sm:col-span-1"><p className="text-[11px] font-medium text-muted-foreground">AI agents at hand</p><p className="mt-1 font-display text-2xl font-bold">04</p></div>
    </div>

    <div className="mt-10 flex items-center justify-between"><div><h2 className="font-display text-lg font-bold">Your workflows</h2><p className="mt-1 text-xs text-muted-foreground">The things you’ve set up to get done.</p></div><Link to="/templates" className="inline-flex items-center gap-1 text-xs font-semibold text-primary">Browse templates <ArrowRight className="h-3.5 w-3.5" /></Link></div>
    <div className="mt-4 overflow-hidden rounded-md border border-border bg-card">
      <div className="hidden grid-cols-[minmax(180px,1.5fr)_minmax(120px,0.8fr)_100px_130px] border-b border-border bg-muted/35 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground md:grid"><span>Name</span><span>Last edited</span><span>Status</span><span className="text-right">Actions</span></div>
      {!ready ? <div className="space-y-2 p-5" aria-label="Loading workflows"><div className="h-12 animate-pulse rounded bg-muted" /><div className="h-12 animate-pulse rounded bg-muted" /></div> : workflows.length === 0 ? <div className="px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary"><Workflow className="h-5 w-5" /></div><h3 className="mt-4 font-display text-lg font-bold">Describe your first task</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Start with something you already do. We’ll help you turn it into a workflow.</p><div className="mt-5 flex flex-wrap justify-center gap-2">{["Summarize class notes", "Draft customer replies", "Write a weekly report"].map((example) => <Link key={example} to="/new" className="rounded-full border border-border px-3 py-2 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary">{example}</Link>)}</div><Button className="mt-6" asChild><Link to="/new"><Sparkles /> Create your first workflow</Link></Button></div> : <div className="divide-y divide-border">
        {workflows.map((workflow) => <div key={workflow.id} className="grid gap-3 px-4 py-4 transition hover:bg-muted/20 sm:px-5 md:grid-cols-[minmax(180px,1.5fr)_minmax(120px,0.8fr)_100px_130px] md:items-center">
          <div className="min-w-0">{renaming === workflow.id ? <form onSubmit={(event) => { event.preventDefault(); submitRename(workflow.id); }} className="flex gap-2"><Input autoFocus value={newName} onChange={(event) => setNewName(event.target.value)} aria-label="Workflow name" className="h-8 max-w-sm text-xs" /><Button type="submit" size="sm">Save</Button><Button type="button" variant="ghost" size="sm" onClick={() => setRenaming(null)}>Cancel</Button></form> : <Link to="/workflow/$id" params={{ id: workflow.id }} className="group block min-w-0"><span className="flex items-center gap-2 truncate text-sm font-semibold group-hover:text-primary">{workflow.name}<ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" /></span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{workflow.nodes.length} steps · {workflow.prompt || "Created from a template"}</span></Link>}</div>
          <p className="text-[11px] text-muted-foreground md:text-xs">Edited {formatShortDate(workflow.updatedAt)}</p>
          <div><StatusMark status={workflow.status} /></div>
          <div className="flex items-center gap-1 md:justify-end"><Button variant="ghost" size="sm" onClick={() => void navigate({ to: "/workflow/$id", params: { id: workflow.id } })}>Open <ArrowRight /></Button><details className="relative"><summary className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-md text-muted-foreground hover:bg-accent" aria-label={`More actions for ${workflow.name}`}><MoreHorizontal className="h-4 w-4" /></summary><div className="absolute right-0 top-9 z-20 w-40 rounded-md border border-border bg-card p-1 shadow-lg"><button type="button" onClick={() => startRename(workflow)} className="w-full rounded px-3 py-2 text-left text-xs hover:bg-accent">Rename workflow</button><button type="button" onClick={() => { if (window.confirm(`Delete “${workflow.name}”? This can’t be undone.`)) deleteWorkflow(workflow.id); }} className="w-full rounded px-3 py-2 text-left text-xs text-destructive hover:bg-destructive/5">Delete workflow</button></div></details></div>
        </div>)}
      </div>}
    </div>

    <div className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
      <div><div className="flex items-center justify-between"><div><h2 className="font-display text-lg font-bold">Start with an example</h2><p className="mt-1 text-xs text-muted-foreground">A helpful place to begin, ready for your changes.</p></div><Link to="/templates" className="text-xs font-semibold text-primary">See all</Link></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{templateRecords.slice(0, 2).map((template) => <Link key={template.id} to="/templates" className="group flex items-start gap-3 rounded-md border border-border bg-card p-4 transition hover:border-primary/30"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><FileText className="h-4 w-4" /></span><span><span className="block text-sm font-semibold group-hover:text-primary">{template.name}</span><span className="mt-1 block text-[11px] leading-5 text-muted-foreground">{template.description}</span></span></Link>)}</div></div>
      <div className="border-l border-border pl-6"><p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Need a fresh idea?</p><h3 className="mt-3 font-display text-base font-bold">A task you do every week is a good place to start.</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Try collecting updates, sorting messages, or creating a study guide.</p><Link to="/new" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">Describe a task <ArrowRight className="h-3 w-3" /></Link></div>
    </div>
  </div></AppShell>;
}

interface AgentFormState { name: string; role: string; description: string; instructions: string; model: string; tools: string[]; color: AgentRecord["color"]; active: boolean; }
const emptyAgent: AgentFormState = { name: "", role: "", description: "", instructions: "", model: "Claude 3.7 Sonnet", tools: [], color: "blue", active: true };
const availableTools = ["Gmail", "Slack", "Google Sheets", "Notion", "Google Docs"];

export function AgentsPage() {
  const { agents, ready, saveAgent } = useDemo();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AgentRecord | null>(null);
  const [form, setForm] = useState<AgentFormState>(emptyAgent);
  const [error, setError] = useState("");

  function openAgent(agent?: AgentRecord) {
    setEditing(agent ?? null);
    setForm(agent ? { name: agent.name, role: agent.role, description: agent.description, instructions: agent.instructions, model: agent.model, tools: [...agent.tools], color: agent.color, active: agent.active } : emptyAgent);
    setError("");
    setDialogOpen(true);
  }

  function submitAgent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.name.trim().length < 2 || form.role.trim().length < 2 || form.instructions.trim().length < 8) {
      setError("Add a name, role, and a few clear instructions to save this agent.");
      return;
    }
    saveAgent({ ...form, name: form.name.trim(), role: form.role.trim(), description: form.description.trim() || form.role.trim() }, editing?.id);
    setDialogOpen(false);
  }

  return <AppShell><div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
    <PageHeading eyebrow="Agent library" title="Meet your helpful team." description="Give each agent a clear role, useful instructions, and the tools it needs." action={<Button onClick={() => openAgent()}><Plus /> Create an agent</Button>} />
    <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{!ready ? <div className="h-48 animate-pulse rounded-md bg-muted" /> : agents.map((agent) => <article key={agent.id} className="group rounded-md border border-border bg-card p-5 transition hover:border-primary/25"><div className="flex items-start gap-3"><div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-agent-${agent.color}/10 text-agent-${agent.color}`}><Bot className="h-5 w-5" /></div><div className="min-w-0 flex-1"><h2 className="truncate font-display text-base font-bold">{agent.name}</h2><p className="mt-1 text-[11px] font-semibold text-primary">{agent.role}</p></div><Button type="button" variant="outline" size="sm" onClick={() => openAgent(agent)}>Edit</Button></div><p className="mt-4 min-h-10 text-xs leading-5 text-muted-foreground">{agent.description}</p><div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3"><span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium">{agent.model}</span>{agent.tools.map((tool) => <span key={tool} className="rounded-full border border-border px-2.5 py-1 text-[10px] text-muted-foreground">{tool}</span>)}</div><details className="mt-3"><summary className="cursor-pointer text-[11px] font-semibold text-muted-foreground hover:text-foreground">View instructions</summary><p className="mt-2 rounded-md bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">{agent.instructions}</p></details></article>)}</div>
    <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"><p className="text-xs text-muted-foreground">Agents are sample helpers in this demo. You can give each one a different role.</p><Link to="/integrations" className="inline-flex items-center gap-1 text-xs font-semibold text-primary">Manage connected tools <ArrowRight className="h-3.5 w-3.5" /></Link></div>
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]"><DialogHeader><DialogTitle>{editing ? "Edit your agent" : "Create an agent"}</DialogTitle><DialogDescription>Give this helper a role, clear instructions, and any useful tools.</DialogDescription></DialogHeader><form onSubmit={submitAgent} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1.5"><label htmlFor="agent-name" className="text-xs font-semibold">Name</label><Input id="agent-name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Study Guide Writer" /></div><div className="space-y-1.5"><label htmlFor="agent-role" className="text-xs font-semibold">Role</label><Input id="agent-role" value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))} placeholder="Learning assistant" /></div></div>
      <div className="space-y-1.5"><label htmlFor="agent-description" className="text-xs font-semibold">Short description</label><Input id="agent-description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="What this helper is good at" /></div>
      <div className="space-y-1.5"><label htmlFor="agent-instructions" className="text-xs font-semibold">Instructions</label><Textarea id="agent-instructions" value={form.instructions} onChange={(event) => setForm((current) => ({ ...current, instructions: event.target.value }))} placeholder="Explain how this agent should approach the work…" className="min-h-[90px]" /></div>
      <div className="space-y-1.5"><label htmlFor="agent-model" className="text-xs font-semibold">Model</label><select id="agent-model" value={form.model} onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"><option>Claude 3.7 Sonnet</option><option>GPT-4o mini</option><option>Gemini 2.5 Flash</option></select></div>
      <fieldset><legend className="text-xs font-semibold">Tools this agent can use</legend><div className="mt-2 flex flex-wrap gap-2">{availableTools.map((tool) => { const selected = form.tools.includes(tool); return <Button key={tool} type="button" variant={selected ? "default" : "outline"} size="sm" aria-pressed={selected} onClick={() => setForm((current) => ({ ...current, tools: selected ? current.tools.filter((item) => item !== tool) : [...current.tools, tool] }))}>{selected ? <Check /> : <Plus />}{tool}</Button>; })}</div></fieldset>
      {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}<DialogFooter><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit">Save agent</Button></DialogFooter>
    </form></DialogContent></Dialog>
  </div></AppShell>;
}

export function IntegrationsPage() {
  const { integrations, ready, toggleIntegration } = useDemo();
  const connected = integrations.filter((item) => item.connected).length;
  return <AppShell><div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
    <PageHeading eyebrow="Integrations" title="Your tools, all together." description="Connect the apps your workflows need. These are sample connections for the demo." />
    <div className="mt-6 flex items-center gap-3 border-b border-border pb-5"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-node-tool/10 text-node-tool"><PlugZap className="h-4 w-4" /></span><p className="text-xs text-muted-foreground"><span className="font-semibold text-foreground">{ready ? connected : "—"} connected</span> · Your demo connection choices are saved in this browser.</p></div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{!ready ? <div className="h-44 animate-pulse rounded-md bg-muted" /> : integrations.map((app) => <article key={app.id} className="flex min-h-[170px] flex-col rounded-md border border-border bg-card p-5"><div className="flex items-start gap-3"><span className={`flex h-11 w-11 items-center justify-center rounded-md bg-integration-${app.color}/10 text-sm font-bold text-integration-${app.color}`}>{app.initials}</span><div className="min-w-0 flex-1"><h2 className="font-display text-base font-bold">{app.name}</h2><p className="mt-1 text-[10px] font-medium text-muted-foreground">{app.category}</p></div>{app.connected ? <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-status-completed"><Check className="h-3 w-3" /> Connected</span> : null}</div><p className="mt-4 flex-1 text-xs leading-5 text-muted-foreground">{app.description}</p><Button type="button" variant={app.connected ? "outline" : "secondary"} size="sm" className="mt-4 w-full" onClick={() => toggleIntegration(app.id)}>{app.connected ? "Disconnect" : "Connect"}</Button></article>)}</div>
    <p className="mt-7 text-[11px] leading-5 text-muted-foreground">Connecting here only changes the sample status. No account access or personal data is requested.</p>
  </div></AppShell>;
}

export function TemplatesPage() {
  const navigate = useNavigate();
  const { createWorkflow } = useDemo();
  const [selectedCategory, setSelectedCategory] = useState("All examples");
  const categories = ["All examples", "For students", "For teachers", "For small business"];
  const visible = selectedCategory === "All examples" ? templateRecords : templateRecords.filter((template) => template.category === selectedCategory);

  function useTemplate(template: (typeof templateRecords)[number]) {
    const stamp = Date.now().toString(36);
    const nodes = template.nodes.map((node, index) => ({ ...node, id: `${stamp}-node-${index}`, position: { ...node.position } }));
    const idMap = new Map(template.nodes.map((node, index) => [node.id, `${stamp}-node-${index}`]));
    const edges = template.edges.map((edge, index) => ({ id: `${stamp}-edge-${index}`, source: idMap.get(edge.source) ?? edge.source, target: idMap.get(edge.target) ?? edge.target }));
    const workflow = createWorkflow(template.name, template.description, nodes, edges);
    void navigate({ to: "/workflow/$id", params: { id: workflow.id } });
  }

  return <AppShell><div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
    <PageHeading eyebrow="Templates" title="A good place to begin." description="Start with a ready-made workflow, then make it work for you." action={<Button variant="outline" asChild><Link to="/new"><Sparkles /> Start from a prompt</Link></Button>} />
    <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Template categories">{categories.map((category) => <Button key={category} type="button" role="tab" aria-selected={selectedCategory === category} variant={selectedCategory === category ? "default" : "outline"} size="sm" onClick={() => setSelectedCategory(category)}>{category}</Button>)}</div>
    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map((template, index) => <article key={template.id} className="flex flex-col overflow-hidden rounded-md border border-border bg-card"><div className={`relative flex h-40 items-center justify-center overflow-hidden bg-muted/50 ${index === 0 ? "template-surface-blue" : index === 1 ? "template-surface-coral" : "template-surface-green"}`}><div className="grid grid-cols-4 items-center gap-2 px-4">{template.nodes.slice(0, 4).map((node, nodeIndex) => <div key={node.id} className="animate-workflow-in flex min-h-14 w-[68px] flex-col items-center justify-center rounded border border-border bg-card/95 p-2 text-center shadow-sm sm:w-[78px]" style={{ animationDelay: `${nodeIndex * 100}ms` }}><span className={`h-2 w-2 rounded-full ${node.type === "input" ? "bg-node-input" : node.type === "agent" ? "bg-node-agent" : node.type === "tool" ? "bg-node-tool" : node.type === "condition" ? "bg-node-condition" : "bg-node-output"}`} /><span className="mt-1 line-clamp-2 text-[8px] font-semibold leading-3">{node.title}</span></div>)}</div><span className="absolute left-4 top-4 rounded-full bg-card/80 px-2.5 py-1 text-[9px] font-semibold text-muted-foreground">{template.category}</span></div><div className="flex flex-1 flex-col p-5"><h2 className="font-display text-base font-bold">{template.name}</h2><p className="mt-2 flex-1 text-xs leading-5 text-muted-foreground">{template.description}</p><div className="mt-4 flex items-center justify-between border-t border-border pt-4"><span className="text-[10px] text-muted-foreground">{template.nodes.length} workflow steps</span><Button size="sm" onClick={() => useTemplate(template)}>Use template <ArrowRight /></Button></div></div></article>)}</div>
  </div></AppShell>;
}

function RunStatusChip({ status }: { status: RunRecord["status"] }) {
  return <StatusMark status={status} />;
}

export function HistoryPage() {
  const { runs, ready } = useDemo();
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => runs.filter((run) => run.workflowName.toLowerCase().includes(query.toLowerCase())), [runs, query]);
  return <AppShell><div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
    <PageHeading eyebrow="Run history" title="See what happened." description="Review previous runs, the time they took, and the result they left behind." />
    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-muted-foreground">{ready ? `${runs.length} sample runs` : "Loading runs…"}</p><div className="relative w-full sm:max-w-[280px]"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search runs by workflow name" placeholder="Find a workflow" className="pl-9" /></div></div>
    <div className="mt-4 overflow-hidden rounded-md border border-border bg-card"><div className="hidden grid-cols-[minmax(180px,1.4fr)_minmax(170px,1fr)_100px_100px_100px] border-b border-border bg-muted/35 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground sm:grid"><span>Workflow</span><span>Started</span><span>Duration</span><span>Status</span><span /></div>{!ready ? <div className="p-6 text-sm text-muted-foreground">Loading your run history…</div> : filtered.length === 0 ? <div className="p-12 text-center"><p className="font-semibold">No runs match that name.</p><p className="mt-1 text-xs text-muted-foreground">Try another word.</p></div> : <div className="divide-y divide-border">{filtered.map((run) => <div key={run.id} className="grid gap-2 px-4 py-4 sm:grid-cols-[minmax(180px,1.4fr)_minmax(170px,1fr)_100px_100px_100px] sm:items-center sm:px-5"><div><Link to="/history/$runId" params={{ runId: run.id }} className="text-sm font-semibold hover:text-primary">{run.workflowName}</Link><p className="mt-1 text-[10px] text-muted-foreground sm:hidden">{formatDateTime(run.startedAt)} · {run.duration}</p></div><p className="hidden text-xs text-muted-foreground sm:block">{formatDateTime(run.startedAt)}</p><p className="hidden text-xs text-muted-foreground sm:block">{run.duration}</p><div><RunStatusChip status={run.status} /></div><Link to="/history/$runId" params={{ runId: run.id }} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">View run <ChevronRight className="h-3.5 w-3.5" /></Link></div>)}</div>}</div>
    <div className="mt-6 flex items-start gap-3 rounded-md border border-border bg-muted/30 p-4"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><p className="text-xs leading-5 text-muted-foreground">These example runs are saved in this browser. Start a workflow to add a new run to this list.</p></div>
  </div></AppShell>;
}

export function RunDetailPage({ runId }: { runId: string }) {
  const { runs } = useDemo();
  const run = runs.find((item) => item.id === runId);
  if (!run) return <AppShell><div className="mx-auto max-w-4xl px-5 py-12 sm:px-8"><PageHeading eyebrow="Run details" title="We couldn’t find that run." description="It may have been removed when the demo was reset." /><Button className="mt-6" asChild><Link to="/history">Back to run history</Link></Button></div></AppShell>;
  return <AppShell><div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
    <Link to="/history" className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary"><ArrowDownRight className="h-3.5 w-3.5 rotate-135" /> Run history</Link>
    <PageHeading eyebrow="Run details" title={run.workflowName} description={`Started ${formatDateTime(run.startedAt)} · ${run.duration}`} action={<RunStatusChip status={run.status} />} />
    <section className="mt-8"><h2 className="font-display text-lg font-bold">What happened</h2><div className="mt-5 ml-3 border-l border-border pl-6">{run.steps.map((step, index) => <div key={step.id} className={`relative pb-8 last:pb-0 ${step.status === "Failed" ? "" : ""}`}><span className={`absolute -left-[31px] top-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background ${step.status === "Completed" ? "bg-status-completed text-primary-foreground" : "bg-status-failed text-primary-foreground"}`}>{step.status === "Completed" ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}</span><div className={`rounded-md border p-4 ${step.status === "Failed" ? "border-status-failed/30 bg-status-failed/5" : "border-border bg-card"}`}><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-semibold">{step.title}</p><p className="mt-1 text-[11px] text-muted-foreground">{step.agentName} · {step.timestamp}</p></div><StatusMark status={step.status} /></div><p className="mt-3 text-xs leading-5 text-muted-foreground">{step.message}</p>{step.error ? <div className="mt-3 rounded-md border border-status-failed/20 bg-background p-3"><p className="text-[10px] font-bold uppercase tracking-[0.1em] text-status-failed">What needs attention</p><p className="mt-1 text-xs leading-5 text-foreground">{step.error}</p><Link to="/integrations" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">Open integrations <ArrowRight className="h-3 w-3" /></Link></div> : null}</div></div>)}</div></section>
    <section className="mt-9 border-t border-border pt-6"><div className="flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /><h2 className="font-display text-lg font-bold">Final result</h2></div><pre className="mt-4 whitespace-pre-wrap rounded-md border border-border bg-card p-5 font-sans text-xs leading-6 text-foreground">{run.output}</pre><Button className="mt-5" variant="outline" asChild><Link to="/workflow/$id" params={{ id: run.workflowId }}>Open workflow <ArrowRight /></Link></Button></section>
  </div></AppShell>;
}