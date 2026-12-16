import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Blocks,
  FlaskConical,
  GitCompareArrows,
  History,
  MessagesSquare,
  MousePointerClick,
  PlayCircle,
  PlugZap,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ReadOnlyFlow } from "@/components/workflow/read-only-flow";
import type { Template } from "@/domain/types";
import { seedAgents, seedIntegrations } from "@/mocks/catalog";
import { templates } from "@/mocks/scenarios";
import { cn } from "@/lib/utils";

const heroTemplate =
  templates.find((template) => template.id === "tpl-client-sales") ?? templates[0]!;

function useTypedText(text: string, active: boolean, speed = 28) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const timer = window.setInterval(() => {
      setCount((value) => {
        if (value >= text.length) {
          window.clearInterval(timer);
          return value;
        }
        return value + 1;
      });
    }, speed);
    return () => window.clearInterval(timer);
  }, [text, active, speed]);
  return { typed: text.slice(0, count), done: count >= text.length };
}

function HeroDemo() {
  const [mounted, setMounted] = useState(false);
  const [cycle, setCycle] = useState(0);
  useEffect(() => setMounted(true), []);
  const { typed, done } = useTypedText(heroTemplate.prompt, mounted);
  const [showFlow, setShowFlow] = useState(false);
  const context = useMemo(() => {
    const now = Date.now();
    return { agents: seedAgents(now), integrations: seedIntegrations(now) };
  }, []);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setShowFlow(true), 450);
    return () => window.clearTimeout(timer);
  }, [done]);

  return (
    <div className="relative rounded-2xl border border-border bg-card p-2 shadow-float">
      <div className="flex items-center gap-1.5 px-3 pb-2 pt-1.5" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="ml-3 text-[11px] font-medium text-muted-foreground">sedata.ai/new</span>
      </div>
      <div className="rounded-xl border border-border bg-subtle p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Describe your task
        </p>
        <p className="mt-2 min-h-12 text-[15px] font-medium leading-6">
          <span className="sr-only">{heroTemplate.prompt}</span>
          <span aria-hidden="true">
            {typed}
            {!done ? (
              <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-primary" />
            ) : null}
          </span>
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-medium transition-opacity",
              done ? "text-primary opacity-100" : "opacity-0",
            )}
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            {showFlow ? "Workflow ready · 5 steps, 2 agents" : "Planning the agents…"}
          </span>
          <Button size="sm" tabIndex={-1} aria-hidden="true" className="pointer-events-none">
            <Wand2 /> Create workflow
          </Button>
        </div>
      </div>
      <div className="relative mt-2 h-[260px] overflow-hidden rounded-xl border border-border sm:h-[300px]">
        {mounted && showFlow ? (
          <ReadOnlyFlow
            key={cycle}
            label="Example workflow: client and salesman agents"
            nodes={heroTemplate.nodes}
            edges={heroTemplate.edges}
            agents={context.agents}
            integrations={context.integrations}
            animateIn
            controls={false}
            interactive={false}
            fitPadding={0.12}
          />
        ) : (
          <div className="canvas-surface flex h-full items-center justify-center">
            <span className="text-xs text-muted-foreground">Your workflow appears here</span>
          </div>
        )}
        {showFlow ? (
          <button
            type="button"
            onClick={() => setCycle((value) => value + 1)}
            className="absolute bottom-2 right-2 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground shadow-card ring-1 ring-border hover:text-foreground"
          >
            Replay
          </button>
        ) : null}
      </div>
    </div>
  );
}

const steps = [
  {
    icon: MessagesSquare,
    title: "Describe it",
    text: "Write what you need in everyday words — “Turn my notes into a quiz.” No setup or code.",
  },
  {
    icon: MousePointerClick,
    title: "Review the plan",
    text: "Sedata.AI drafts a visual workflow of agents and apps. Drag, rename and connect steps until it’s right.",
  },
  {
    icon: PlayCircle,
    title: "Run and watch",
    text: "See each agent work step by step, how they hand work to each other, and the final result.",
  },
];

const features = [
  {
    icon: Blocks,
    title: "Visual builder",
    text: "Five clear step types — Input, Agent, Tool, Condition and Output — on a canvas you can move and zoom.",
  },
  {
    icon: MessagesSquare,
    title: "Message hub",
    text: "Agents pass work through one hub. Every handoff is shown, and a turn limit stops endless loops.",
  },
  {
    icon: PlugZap,
    title: "App connections",
    text: "Gmail, Google Sheets, Shopify and more — with plain-language permissions before you connect.",
  },
  {
    icon: FlaskConical,
    title: "Saved tests",
    text: "Save a sample input and the checks it should pass. Re-run them after every change.",
  },
  {
    icon: GitCompareArrows,
    title: "Versions",
    text: "Every save is kept. Compare two versions side by side and restore one without losing history.",
  },
  {
    icon: History,
    title: "Run history",
    text: "Look back at any run: what each agent said, which apps were used, and what to fix if it failed.",
  },
];

const audiences: Template["audience"][] = ["Students", "Teachers", "Small business", "Office"];

export function LandingPage() {
  const [audience, setAudience] = useState<Template["audience"]>("Students");
  const audienceTemplates = templates.filter((template) => template.audience === audience);

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-10">
          <Brand to="/" />
          <nav
            aria-label="Main"
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
          >
            <a href="#how" className="hover:text-foreground">
              How it works
            </a>
            <a href="#who" className="hover:text-foreground">
              Who it’s for
            </a>
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Log in</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/signup">Try the demo</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div
            className="hero-aura pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_75%_10%,color-mix(in_oklch,var(--color-primary)_14%,transparent),transparent_70%),radial-gradient(40%_40%_at_10%_80%,color-mix(in_oklch,var(--color-coral)_10%,transparent),transparent_70%)]"
            aria-hidden="true"
          />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:px-10 lg:pb-28 lg:pt-20">
            <div className="animate-fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground shadow-card">
                <span className="size-1.5 rounded-full bg-coral" aria-hidden="true" />
                No-code multi-agent workflows
              </p>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[56px]">
                Tell it the task.
                <br />
                <span className="text-primary">Watch a team of agents</span> do the work.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                Sedata.AI turns a plain-language request into a visual workflow of AI agents and the
                apps they use. Review it, run it, and see every step — no code required.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link to="/signup">
                    Start building free <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/login">Open the demo workspace</Link>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {["Ready-made templates", "See every agent step", "Safe, simulated runs"].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <BadgeCheck className="size-4 text-status-completed" aria-hidden="true" />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>
            <div className="animate-fade-up [animation-delay:120ms]">
              <HeroDemo />
            </div>
          </div>
        </section>

        <section id="how" className="border-y border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
              How it works
            </p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-bold tracking-tight">
              From a sentence to a working workflow in three steps
            </h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="relative rounded-2xl border border-border bg-background p-6"
                >
                  <span className="absolute right-5 top-5 font-display text-4xl font-extrabold text-border">
                    {index + 1}
                  </span>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-raised">
                    <step.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="who" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                Who it’s for
              </p>
              <h2 className="mt-2 max-w-xl font-display text-3xl font-bold tracking-tight">
                Built for people with real work, not programmers
              </h2>
            </div>
            <div role="tablist" aria-label="Audience" className="audience-tabs">
              <span
                className="audience-tabs__indicator"
                aria-hidden="true"
                style={{ "--tab-index": audiences.indexOf(audience) } as CSSProperties}
              />
              {audiences.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={audience === item}
                  onClick={() => setAudience(item)}
                  className={cn(
                    "relative z-10 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors",
                    audience === item
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2" role="tabpanel" aria-label={audience}>
            {audienceTemplates.map((template) => (
              <article
                key={template.id}
                className="motion-card rounded-2xl border border-border bg-card p-6 shadow-card"
              >
                <h3 className="font-display text-lg font-bold">{template.name}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {template.description}
                </p>
                <p className="mt-4 rounded-xl bg-subtle px-4 py-3 text-sm italic text-foreground/80">
                  “{template.prompt}”
                </p>
                <p className="mt-4 text-xs font-medium text-muted-foreground">
                  {template.nodes.length} steps ·{" "}
                  {template.nodes.filter((node) => node.kind === "agent").length} agents
                </p>
              </article>
            ))}
          </div>
        </section>

        <section id="features" className="border-t border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
              Features
            </p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-bold tracking-tight">
              Everything you need to trust what your agents do
            </h2>
            <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="motion-card bg-card p-6">
                  <feature.icon className="size-5 text-primary" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-base font-bold">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-3xl bg-auth-panel px-8 py-14 text-auth-panel-foreground dark:ring-1 dark:ring-border sm:px-14">
            <div
              className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-primary/40 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative max-w-xl">
              <h2 className="font-display text-3xl font-bold tracking-tight">
                Try it with the demo workspace
              </h2>
              <p className="mt-3 text-base leading-7 text-auth-panel-foreground/70">
                Six ready-made workflows, thirteen agents and sample app connections are waiting.
                Everything runs as a safe simulation in your browser.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" variant="coral">
                  <Link to="/login">
                    Open the demo <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-auth-panel-foreground/20 bg-transparent text-auth-panel-foreground hover:bg-auth-panel-foreground/10 hover:text-auth-panel-foreground"
                >
                  <Link to="/signup">Create an account</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <Brand to="/" />
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Phase 1 demo · all data stays in your browser
          </p>
        </div>
      </footer>
    </div>
  );
}
