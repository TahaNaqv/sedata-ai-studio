import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Bot, CircleHelp, LayoutDashboard, LogOut, PlugZap, RotateCcw, Sparkles, Workflow } from "lucide-react";
import { useState } from "react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/lib/demo-context";

const navigation = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/templates", label: "Templates", icon: Workflow },
  { to: "/agents", label: "Agent library", icon: Bot },
  { to: "/integrations", label: "Integrations", icon: PlugZap },
  { to: "/history", label: "Run history", icon: RotateCcw },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { resetDemo } = useDemo();
  const [resetDone, setResetDone] = useState(false);

  async function handleReset() {
    if (!window.confirm("Reset all sample workflows, agents, and runs to their original demo state?")) return;
    await resetDemo();
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 2200);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[244px] border-r border-border bg-card lg:flex lg:flex-col">
        <div className="flex h-[76px] items-center px-6"><Brand href="/dashboard" /></div>
        <div className="px-4 pt-5">
          <Link to="/new" className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">
            <Sparkles className="h-4 w-4" /> Create a workflow
          </Link>
        </div>
        <nav className="flex-1 space-y-1 px-3 pt-7" aria-label="Main navigation">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Workspace</p>
          {navigation.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || (to === "/history" && pathname.startsWith("/history/")) || (to === "/dashboard" && pathname.startsWith("/workflow/"));
            return (
              <Link key={to} to={to} className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition ${active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}>
                <Icon className="h-[17px] w-[17px]" />{label}
              </Link>
            );
          })}
        </nav>
        <div className="m-4 border-t border-border pt-3">
          <button type="button" onClick={handleReset} className="flex h-9 w-full items-center gap-3 rounded-md px-3 text-left text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground">
            <RotateCcw className="h-4 w-4" /> {resetDone ? "Demo reset" : "Reset demo data"}
          </button>
          <Link to="/" className="mt-1 flex h-9 items-center gap-3 rounded-md px-3 text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground">
            <LogOut className="h-4 w-4" /> Back to home
          </Link>
          <div className="mt-4 flex items-center gap-3 rounded-md bg-muted/70 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">TN</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">Taha Naqvi</p><p className="truncate text-[11px] text-muted-foreground">Demo workspace</p></div>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </aside>

      <div className="lg:pl-[244px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
          <div className="lg:hidden"><Brand href="/dashboard" /></div>
          <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex"><span className="h-2 w-2 rounded-full bg-status-completed" /> All changes saved</div>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/new" className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground transition hover:bg-accent"><Sparkles className="h-4 w-4 text-primary" /><span className="hidden sm:inline">New workflow</span><span className="sm:hidden">New</span></Link>
            <Button variant="ghost" size="icon" aria-label="Help and support" title="Help and support" className="hidden sm:inline-flex"><CircleHelp className="h-4 w-4" /></Button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground" aria-label="Taha Naqvi">TN</div>
          </div>
        </header>
        <main className="min-h-[calc(100vh-68px)] pb-24 lg:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur lg:hidden" aria-label="Main navigation">
        {navigation.map(({ to, label, icon: Icon }) => {
          const active = pathname === to || (to === "/history" && pathname.startsWith("/history/")) || (to === "/dashboard" && pathname.startsWith("/workflow/"));
          return <Link key={to} to={to} className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}><Icon className="h-[17px] w-[17px]" />{label}</Link>;
        })}
      </nav>
    </div>
  );
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow ? <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.1em] text-primary">{eyebrow}</p> : null}
        <h1 className="font-display text-3xl font-bold leading-tight sm:text-[34px]">{title}</h1>
        {description ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}