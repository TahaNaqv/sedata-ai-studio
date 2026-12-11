import dagre from "dagre";
import { createElement, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronRight, Eye, EyeOff, FileText, GraduationCap, LayoutDashboard, MessageSquareText, RotateCcw, Sparkles, Store, Users, Workflow, Zap } from "lucide-react";

import { Brand } from "@/components/brand";
import { AppShell, PageHeading } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useDemo } from "@/lib/demo-context";
import type { NodeKind, WorkflowEdge, WorkflowNode } from "@/lib/demo-data";

const audienceExamples = [
  { name: "Students", icon: GraduationCap, color: "bg-node-input/10 text-node-input", prompt: "Turn my lecture notes into a summary and a 10-question quiz." },
  { name: "Teachers", icon: Users, color: "bg-node-agent/10 text-node-agent", prompt: "Grade essays against a rubric and write kind, useful feedback." },
  { name: "Small business", icon: Store, color: "bg-node-tool/10 text-node-tool", prompt: "Read customer emails, sort them, and draft thoughtful replies." },
  { name: "Office", icon: FileText, color: "bg-node-condition/10 text-node-condition", prompt: "Collect weekly sales data and write a report email." },
];

function LandingWorkflow() {
  const steps = [
    { title: "Your task", subtitle: "Lecture notes", kind: "input" },
    { title: "Study Guide Writer", subtitle: "Finds the main ideas", kind: "agent" },
    { title: "Quiz Maker", subtitle: "Creates 10 questions", kind: "agent" },
    { title: "Study pack", subtitle: "Ready to review", kind: "output" },
  ] as const;
  return (
    <div className="relative mx-auto w-full max-w-[500px] overflow-hidden rounded-lg border border-border bg-card p-5 shadow-[0_28px_70px_-48px_var(--color-primary)] sm:p-7" aria-label="Example visual workflow">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Your workflow</p><p className="mt-1 text-sm font-semibold">Lecture notes to study pack</p></div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-status-completed/10 px-2.5 py-1 text-[10px] font-semibold text-status-completed"><Check className="h-3 w-3" /> Ready</span>
      </div>
      <div className="space-y-2 py-4">
        {steps.map((step, index) => {
          const Icon = step.kind === "input" ? FileText : step.kind === "output" ? Sparkles : Workflow;
          return <div key={step.title} className="animate-workflow-in flex items-center gap-3 rounded-md border border-border bg-background px-3 py-2.5" style={{ animationDelay: `${index * 140}ms` }}>
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${step.kind === "input" ? "bg-node-input/10 text-node-input" : step.kind === "output" ? "bg-node-output/10 text-node-output" : "bg-node-agent/10 text-node-agent"}`}><Icon className="h-4 w-4" /></div>
            <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{step.title}</p><p className="mt-0.5 truncate text-[11px] text-muted-foreground">{step.subtitle}</p></div>
            {index < steps.length - 1 ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" /> : <Check className="h-4 w-4 shrink-0 text-status-completed" />}
          </div>;
        })}
      </div>
      <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2.5 text-[11px] text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> 2 helpful agents, working together</div>
    </div>
  );
}

export function LandingPage() {
  const [audience, setAudience] = useState(0);
  const [typedPrompt, setTypedPrompt] = useState("");
  const targetPrompt = audienceExamples[audience]?.prompt ?? audienceExamples[0]?.prompt ?? "";

  useEffect(() => {
    let position = 0;
    setTypedPrompt("");
    const timer = window.setInterval(() => {
      position += 1;
      setTypedPrompt(targetPrompt.slice(0, position));
      if (position >= targetPrompt.length) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [targetPrompt]);

  return (
    <div className="overflow-hidden bg-background text-foreground">
      <header className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Brand />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex" aria-label="Main navigation">
          <a href="#how-it-works" className="transition hover:text-foreground">How it works</a>
          <a href="#for-you" className="transition hover:text-foreground">Who it’s for</a>
          <a href="#what-you-can-do" className="transition hover:text-foreground">What you can do</a>
        </nav>
        <div className="flex items-center gap-2"><Button variant="ghost" size="sm" asChild><LinkLogin /></Button><Button size="sm" className="h-9" asChild><LinkStart>Try the demo <ArrowUpRight /></LinkStart></Button></div>
      </header>

      <section className="relative mx-auto grid min-h-[620px] max-w-7xl items-center gap-14 px-5 pb-16 pt-12 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:pb-24 md:pt-12">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> A calmer way to get things done</p>
          <h1 className="font-display text-[46px] font-bold leading-[1.04] sm:text-[62px]">A task in.<br /><span className="text-primary">A team of agents</span> at work.</h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">Tell Sedata.AI what you need in everyday words. Build a helpful workflow, then see each step come together.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Button size="lg" className="h-12 px-6" asChild><LinkStart>Try the demo <ArrowRight /></LinkStart></Button><a href="#how-it-works" className="inline-flex h-12 items-center gap-2 px-2 text-sm font-semibold text-foreground transition hover:text-primary">See how it works <ArrowDown className="h-4 w-4" /></a></div>
          <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><span className="flex -space-x-2"><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-background bg-node-input/15 text-node-input"><GraduationCap className="h-3.5 w-3.5" /></span><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-background bg-node-agent/15 text-node-agent"><Users className="h-3.5 w-3.5" /></span><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-background bg-node-tool/15 text-node-tool"><Store className="h-3.5 w-3.5" /></span></span><span>Made for students, teachers, and busy teams</span></div>
        </div>
        <div className="relative z-10 mx-auto w-full max-w-[510px]">
          <div className="mb-4 rounded-lg border border-border bg-card p-4 shadow-sm">
            <label htmlFor="demo-prompt" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Start with one simple sentence</label>
            <div id="demo-prompt" className="min-h-[54px] text-sm leading-6 text-foreground">{typedPrompt}<span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-primary align-middle" aria-hidden="true" /></div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3"><span className="text-[10px] text-muted-foreground">No technical setup needed</span><span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground"><Sparkles className="h-3.5 w-3.5" /> Make it</span></div>
          </div>
          <LandingWorkflow />
          <div className="absolute -right-4 -top-5 z-20 hidden animate-float items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold shadow-md sm:flex"><span className="h-2 w-2 rounded-full bg-status-running" /> AI agents working together</div>
        </div>
        <div className="pointer-events-none absolute -right-24 top-20 h-[480px] w-[480px] rounded-full border border-primary/5" aria-hidden="true" />
      </section>

      <section id="how-it-works" className="border-y border-border bg-card">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-xl"><p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">Simple from the start</p><h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Your idea becomes a workflow in three steps.</h2></div>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { number: "01", icon: MessageSquareText, title: "Describe your task", text: "Write what you want done, the same way you’d explain it to a teammate." },
              { number: "02", icon: Workflow, title: "Shape your workflow", text: "See the steps, connect helpful agents, and make it your own." },
              { number: "03", icon: Zap, title: "Run and review", text: "Watch the work happen and review the result before you use it." },
            ].map((step) => <div key={step.number} className="border-t-2 border-primary/15 pt-5"><div className="flex items-center justify-between"><span className="font-display text-sm font-bold text-primary">{step.number}</span><step.icon className="h-5 w-5 text-primary" /></div><h3 className="mt-6 font-display text-lg font-bold">{step.title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{step.text}</p></div>)}
          </div>
        </div>
      </section>

      <section id="for-you" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="grid items-start gap-10 md:grid-cols-[0.8fr_1.2fr]">
          <div><p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">Made for your kind of work</p><h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Helpful for the work you already do.</h2><p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">Pick an example to see how a simple request can turn into a working team.</p></div>
          <div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Choose an audience">
              {audienceExamples.map((item, index) => <button key={item.name} role="tab" type="button" aria-selected={audience === index} onClick={() => setAudience(index)} className={`flex min-h-[76px] flex-col items-start justify-between rounded-md border p-3 text-left transition ${audience === index ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-accent"}`}><item.icon className={`h-4 w-4 ${audience === index ? "text-primary" : "text-muted-foreground"}`} /><span className="text-xs font-semibold">{item.name}</span></button>)}
            </div>
            <div className="mt-3 flex min-h-[110px] flex-col justify-between rounded-md bg-primary p-5 text-primary-foreground sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[0.12em] opacity-75">{audienceExamples[audience]?.name} example</p><p className="mt-2 max-w-xl text-sm font-medium leading-6">“{audienceExamples[audience]?.prompt}”</p></div><Button variant="secondary" size="sm" className="mt-4 shrink-0 sm:mt-0" asChild><LinkStart>Try it <ArrowRight /></LinkStart></Button></div>
          </div>
        </div>
      </section>

      <section id="what-you-can-do" className="border-y border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">Everything in one place</p><h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">A little more room to think.</h2></div><p className="max-w-sm text-sm leading-6 text-muted-foreground">Keep the moving parts visible, so you can focus on the outcome.</p></div>
          <div className="mt-9 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Workflow, title: "Visual workflows", text: "See each step and how the work moves." },
              { icon: Users, title: "Helpful agents", text: "Give each helper a clear role and set of tools." },
              { icon: Zap, title: "Runs you can follow", text: "See progress, messages, and the final result." },
              { icon: RotateCcw, title: "Versions and history", text: "Look back at runs and restore earlier work." },
            ].map((feature) => <div key={feature.title} className="min-h-[185px] bg-card p-6"><feature.icon className="h-5 w-5 text-primary" /><h3 className="mt-6 font-display text-base font-bold">{feature.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-7 rounded-lg bg-primary px-6 py-9 text-primary-foreground sm:flex-row sm:items-center sm:px-10 sm:py-12"><div><p className="text-xs font-bold uppercase tracking-[0.12em] opacity-70">Try Sedata.AI</p><h2 className="mt-2 font-display text-3xl font-bold">Make space for your best work.</h2><p className="mt-2 text-sm leading-6 opacity-80">Explore a complete, ready-to-try demo workspace.</p></div><Button variant="secondary" size="lg" className="h-12 shrink-0" asChild><LinkStart>Open the demo <ArrowRight /></LinkStart></Button></div>
      </section>
      <footer className="border-t border-border"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8"><Brand /><p className="text-xs text-muted-foreground">Small steps. Good work. © Sedata.AI</p></div></footer>
    </div>
  );
}

function LinkLogin({ children = "Log in" }: { children?: React.ReactNode }) {
  return <Link to="/login" className="px-3 py-2 text-sm font-semibold text-foreground transition hover:text-primary">{children}</Link>;
}

function LinkStart({ children }: { children: React.ReactNode }) {
  return <Link to="/login" className="inline-flex items-center gap-2">{children}</Link>;
}

export function LoginPage({ initialMode = "login" }: { initialMode?: "login" | "signup" }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (mode === "signup" && name.trim().length < 2) {
      setError("Add your name so we know what to call you.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter an email address in the right format.");
      return;
    }
    if (password.length < 6) {
      setError("Your password needs at least 6 characters.");
      return;
    }
    if (mode === "login" && (email !== "demo@sedata.ai" || password !== "demo1234")) {
      setError("This is a demo sign-in. Use the sample account shown below.");
      return;
    }
    void navigate({ to: "/dashboard" });
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[0.92fr_1.08fr]">
      <section className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute -right-32 top-28 h-[500px] w-[500px] rounded-full border border-primary-foreground/10" aria-hidden="true" />
        <div className="absolute -right-10 top-52 h-[310px] w-[310px] rounded-full border border-primary-foreground/10" aria-hidden="true" />
        <Brand dark />
        <div className="relative max-w-lg"><p className="text-xs font-bold uppercase tracking-[0.14em] opacity-70">A calmer way to get things done</p><h1 className="mt-4 font-display text-5xl font-bold leading-tight">Good work doesn’t have to be done alone.</h1><p className="mt-5 max-w-md text-base leading-7 opacity-75">Bring your everyday tasks. Build a small team of helpful agents to move them forward.</p></div>
        <div className="relative flex items-center gap-4 border-t border-primary-foreground/15 pt-5"><div className="flex -space-x-2"><span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary bg-node-input text-primary-foreground"><GraduationCap className="h-4 w-4" /></span><span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary bg-node-tool text-primary-foreground"><Store className="h-4 w-4" /></span><span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary bg-node-agent text-primary-foreground"><Users className="h-4 w-4" /></span></div><p className="text-xs opacity-70">Made for real work, by real people.</p></div>
      </section>
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-20">
        <div className="lg:hidden"><Brand /></div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">Welcome to Sedata.AI</p><h2 className="mt-3 font-display text-3xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h2><p className="mt-2 text-sm text-muted-foreground">{mode === "login" ? "Sign in to pick up where you left off." : "Start building helpful workflows today."}</p></div>
          <div className="grid grid-cols-2 border-b border-border" role="tablist" aria-label="Account type"><button type="button" role="tab" aria-selected={mode === "login"} onClick={() => { setMode("login"); setError(""); }} className={`h-10 border-b-2 text-sm font-semibold ${mode === "login" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}>Log in</button><button type="button" role="tab" aria-selected={mode === "signup"} onClick={() => { setMode("signup"); setError(""); }} className={`h-10 border-b-2 text-sm font-semibold ${mode === "signup" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}>Sign up</button></div>
          <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
            {mode === "signup" ? <div className="space-y-2"><label htmlFor="full-name" className="text-xs font-semibold">Your name</label><Input id="full-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Taha Naqvi" /></div> : null}
            <div className="space-y-2"><label htmlFor="email" className="text-xs font-semibold">Email address</label><Input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
            <div className="space-y-2"><label htmlFor="password" className="text-xs font-semibold">Password</label><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="pr-11" /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)} className="absolute right-0 top-0"><Eye className={showPassword ? "hidden" : "h-4 w-4"} /><EyeOff className={showPassword ? "h-4 w-4" : "hidden"} /></Button></div></div>
            {error ? <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs leading-5 text-destructive">{error}</p> : null}
            <Button type="submit" className="h-11 w-full">{mode === "login" ? "Log in to your workspace" : "Create account"}<ArrowRight /></Button>
          </form>
          {mode === "login" ? <div className="mt-6 rounded-md border border-border bg-muted/40 p-4"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><p className="text-xs font-semibold">Demo account</p></div><p className="mt-2 text-xs leading-5 text-muted-foreground">Use the sample sign-in below. This demo doesn’t collect real account details.</p><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><code className="rounded bg-background px-2 py-1 text-[11px] text-foreground">demo@sedata.ai · demo1234</code><Button type="button" variant="outline" size="sm" onClick={() => { setEmail("demo@sedata.ai"); setPassword("demo1234"); setError(""); }}>Fill it in</Button></div></div> : null}
          <p className="mt-7 text-center text-xs text-muted-foreground">{mode === "login" ? "New to Sedata.AI?" : "Already have an account?"} <button type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }} className="font-semibold text-primary hover:underline">{mode === "login" ? "Create an account" : "Log in"}</button></p>
        </div>
        <p className="pb-2 text-center text-[10px] text-muted-foreground">A safe demo space · Sample data only</p>
      </section>
    </div>
  );
}

const promptSuggestions = [
  "Turn my lecture notes into a summary and a 10-question quiz.",
  "Grade essays against a rubric and write feedback.",
  "Read customer emails, sort them, and draft replies.",
  "Collect weekly sales data and write a report email.",
];

function generatedWorkflow(prompt: string): { nodes: WorkflowNode[]; edges: WorkflowEdge[]; name: string } {
  const lower = prompt.toLowerCase();
  const name = lower.includes("essay") ? "Essay feedback helper" : lower.includes("email") ? "Customer email helper" : lower.includes("sales") ? "Weekly sales report" : lower.includes("notes") || lower.includes("quiz") ? "Lecture notes to study pack" : "My new workflow";
  const inputTitle = lower.includes("email") ? "Customer email" : lower.includes("essay") ? "Student essay" : lower.includes("sales") ? "Report week" : "Your task";
  const agentOne = lower.includes("essay") ? "Rubric Reviewer" : lower.includes("email") ? "Inbox Sorter" : lower.includes("sales") ? "Data Collector" : "Study Guide Writer";
  const agentTwo = lower.includes("essay") ? "Feedback Writer" : lower.includes("email") ? "Reply Writer" : lower.includes("sales") ? "Report Writer" : "Quiz Maker";
  const outputTitle = lower.includes("essay") ? "Feedback notes" : lower.includes("email") ? "Reply draft" : lower.includes("sales") ? "Report email" : "Study pack";
  const blocks: Array<{ type: NodeKind; title: string; description: string }> = [
    { type: "input", title: inputTitle, description: "Your task starts here" },
    { type: "agent", title: agentOne, description: "Finds the useful details" },
    ...(lower.includes("condition") || lower.includes("sort") ? [{ type: "condition" as const, title: "Choose a path", description: "Sends each item where it belongs" }] : []),
    { type: "agent", title: agentTwo, description: "Creates a helpful next step" },
    { type: "output", title: outputTitle, description: "Ready for you to review" },
  ];
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: "LR", nodesep: 35, ranksep: 75, marginx: 40, marginy: 45 });
  blocks.forEach((block, index) => graph.setNode(String(index), { width: 224, height: 92 }));
  blocks.slice(1).forEach((_, index) => graph.setEdge(String(index), String(index + 1)));
  dagre.layout(graph);
  const nodes = blocks.map((block, index) => {
    const point = graph.node(String(index));
    return {
      id: `generated-${Date.now().toString(36)}-${index}`,
      ...block,
      description: block.type === "agent" ? `${block.description} · ${block.title === agentOne ? "Claude 3.7 Sonnet" : "GPT-4o mini"}` : block.description,
      ...(block.type === "agent" ? { model: block.title === agentOne ? "Claude 3.7 Sonnet" : "GPT-4o mini" } : {}),
      position: { x: point.x - 112, y: point.y - 46 },
    };
  });
  const edges = nodes.slice(1).map((node, index) => ({ id: `generated-edge-${index}`, source: nodes[index]?.id ?? "", target: node.id }));
  return { nodes, edges, name };
}

export function NewWorkflowPage() {
  const navigate = useNavigate();
  const { createWorkflow } = useDemo();
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [step, setStep] = useState(-1);
  const [visibleNodes, setVisibleNodes] = useState(0);
  const steps = useMemo(() => ["Understanding your task…", "Choosing helpful agents…", "Connecting the steps…"], []);

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (prompt.trim().length < 8) {
      setError("Add a little more detail about the task you want help with.");
      return;
    }
    setError("");
    setStep(0);
    await new Promise((resolve) => window.setTimeout(resolve, 520));
    setStep(1);
    await new Promise((resolve) => window.setTimeout(resolve, 560));
    setStep(2);
    await new Promise((resolve) => window.setTimeout(resolve, 460));
    const generated = generatedWorkflow(prompt.trim());
    const workflow = createWorkflow(generated.name, prompt.trim(), generated.nodes, generated.edges);
    setStep(3);
    for (let count = 1; count <= generated.nodes.length; count += 1) {
      setVisibleNodes(count);
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
    await new Promise((resolve) => window.setTimeout(resolve, 360));
    void navigate({ to: "/workflow/$id", params: { id: workflow.id } });
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <PageHeading eyebrow="New workflow" title="What would you like to get done?" description="Tell us the outcome you want. We’ll shape a first draft you can change anytime." />
        <div className="mx-auto mt-10 grid max-w-5xl gap-8 lg:grid-cols-[1fr_0.72fr] lg:gap-12">
          <form className="space-y-4" onSubmit={generate}>
            <label htmlFor="task-prompt" className="text-sm font-semibold">Describe your task</label>
            <Textarea id="task-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={700} placeholder="For example: Turn my lecture notes into a summary and a 10-question quiz…" className="min-h-[190px] resize-y rounded-md border-border bg-card p-4 text-sm leading-6 placeholder:text-muted-foreground/70" aria-describedby="prompt-hint" />
            <div className="flex items-center justify-between"><p id="prompt-hint" className="text-[11px] text-muted-foreground">{prompt.length}/700 · Keep it simple, like you’d ask a teammate.</p><span className="text-[11px] text-muted-foreground">{prompt.trim().length < 8 ? "A few more words needed" : "Ready to build"}</span></div>
            {error ? <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">{error}</p> : null}
            <div className="flex flex-wrap gap-2 pt-1">{promptSuggestions.map((example) => <button key={example} type="button" onClick={() => { setPrompt(example); setError(""); }} className="rounded-full border border-border bg-card px-3 py-2 text-left text-[11px] text-muted-foreground transition hover:border-primary/40 hover:text-primary">{example}</button>)}</div>
            <Button type="submit" size="lg" disabled={step >= 0} className="mt-2 h-12 w-full bg-node-coral text-primary-foreground hover:bg-node-coral/90 sm:w-auto sm:px-7"><Sparkles className="h-4 w-4" /> {step >= 0 ? "Building your workflow…" : "Generate my workflow"}</Button>
          </form>

          <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between"><div><p className="font-display text-base font-bold">A first draft, made for you</p><p className="mt-1 text-xs text-muted-foreground">A good starting point, not a final answer.</p></div><span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary"><Workflow className="h-4 w-4" /></span></div>
            <div className="mt-6 space-y-3" aria-live="polite">
              {(step >= 0 ? steps : ["Understanding your task", "Choosing helpful agents", "Connecting the steps"]).map((label, index) => <div key={label} className={`flex items-center gap-3 text-xs ${step > index || step === 3 ? "text-status-completed" : step === index ? "text-foreground" : "text-muted-foreground/65"}`}><span className={`flex h-6 w-6 items-center justify-center rounded-full ${step > index || step === 3 ? "bg-status-completed/10" : step === index ? "bg-primary/10" : "bg-muted"}`}>{step > index || step === 3 ? <Check className="h-3.5 w-3.5" /> : step === index ? <span className="h-2 w-2 animate-pulse rounded-full bg-primary" /> : <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />}</span>{label}{step === index && step < 3 ? <span className="ml-auto text-[10px] text-muted-foreground">Working…</span> : null}</div>)}
            </div>
            {step >= 3 ? <div className="mt-5 space-y-2 border-t border-border pt-4">{(generatedWorkflow(prompt).nodes.slice(0, visibleNodes)).map((node) => <div key={node.id} className="animate-workflow-in flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2"><span className={`h-2 w-2 rounded-full ${node.type === "input" ? "bg-node-input" : node.type === "agent" ? "bg-node-agent" : node.type === "condition" ? "bg-node-condition" : "bg-node-output"}`} /><span className="min-w-0 flex-1 truncate text-[11px] font-medium">{node.title}</span><Check className="h-3 w-3 text-status-completed" /></div>)}</div> : <div className="mt-6 rounded-md border border-dashed border-border bg-muted/30 p-5"><div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Sparkles className="h-4 w-4 text-primary" /> Your workflow will appear here</div><div className="mt-4 grid grid-cols-3 gap-2"><span className="h-10 rounded-md bg-node-input/10" /><span className="h-10 rounded-md bg-node-agent/10" /><span className="h-10 rounded-md bg-node-output/10" /></div></div>}
            <div className="mt-5 flex items-start gap-2 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground"><span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-node-coral" /> You’ll be able to change every step in the workflow builder.</div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}