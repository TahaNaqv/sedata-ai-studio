import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bot,
  ChevronsUpDown,
  FlaskConical,
  History,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  PlugZap,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BrandMark, Brand } from "@/components/brand";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Skeleton } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useLogout, useResetDemo, useSession } from "@/hooks/use-data";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const navigation = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: ["/dashboard", "/workflow", "/new"],
  },
  { to: "/templates", label: "Templates", icon: LayoutTemplate, match: ["/templates"] },
  { to: "/agents", label: "Agent library", icon: Bot, match: ["/agents"] },
  { to: "/integrations", label: "Integrations", icon: PlugZap, match: ["/integrations"] },
  { to: "/history", label: "Run history", icon: History, match: ["/history"] },
] as const;

function NavLinks({ onNavigate, compact = false }: { onNavigate?: () => void; compact?: boolean }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav aria-label="Main" className="space-y-0.5">
      {navigation.map(({ to, label, icon: Icon, match }) => {
        const active = match.some(
          (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
        );
        return (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            {...(compact ? { "aria-label": label, title: label } : {})}
            className={cn(
              "group flex h-9 items-center gap-3 rounded-lg text-sm font-medium transition-colors",
              compact ? "w-10 justify-center" : "px-3",
              active
                ? "bg-primary/8 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon
              className={cn(
                "size-[18px]",
                active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
              )}
              aria-hidden="true"
            />
            {compact ? null : label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Icon-only rail used on the workflow editor, so the canvas gets the full width. */
function SidebarRail() {
  return (
    <div className="flex h-full flex-col items-center gap-3 py-3">
      <Link to="/dashboard" aria-label="Sedata.AI dashboard" className="flex h-10 items-center">
        <BrandMark className="size-8" />
      </Link>
      <Button asChild size="icon" aria-label="New workflow" title="New workflow">
        <Link to="/new">
          <Sparkles />
        </Link>
      </Button>
      <div className="mt-2 w-full border-t border-border pt-3">
        <div className="flex justify-center">
          <NavLinks compact />
        </div>
      </div>
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Brand to="/dashboard" />
      </div>
      <div className="px-4 pb-2 pt-3">
        <Button asChild className="w-full justify-start" onClick={onNavigate}>
          <Link to="/new">
            <Sparkles /> New workflow
          </Link>
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pt-4">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Workspace
        </p>
        <NavLinks {...(onNavigate ? { onNavigate } : {})} />
      </div>
      <div className="m-3 rounded-xl border border-dashed border-border bg-subtle p-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <FlaskConical className="size-3.5 text-coral-ink" aria-hidden="true" /> Demo workspace
        </div>
        <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
          Sample data only. No real AI models or apps are contacted.
        </p>
      </div>
    </div>
  );
}

function UserMenu() {
  const { data: session } = useSession();
  const logout = useLogout();
  const reset = useResetDemo();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const name = session?.name ?? "Demo user";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-muted"
          >
            <span className="sr-only">Account menu: </span>
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {initials(name)}
            </span>
            <span className="hidden min-w-0 sm:block">
              <span className="block max-w-36 truncate text-sm font-semibold leading-4">
                {name}
              </span>
              <span className="block max-w-36 truncate text-[11px] text-muted-foreground">
                {session?.email}
              </span>
            </span>
            <ChevronsUpDown
              className="hidden size-3.5 text-muted-foreground sm:block"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="font-normal">
            <p className="text-sm font-semibold">{name}</p>
            <p className="text-xs text-muted-foreground">{session?.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
            <RotateCcw /> Reset demo data
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              logout.mutate(undefined, {
                onSuccess: () => {
                  toast.success("You’ve signed out.");
                  void navigate({ to: "/login" });
                },
              })
            }
          >
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset the demo data?"
        description="All workflows, agents, app connections, runs and tests go back to the original samples. You’ll stay signed in."
        confirmLabel="Reset demo data"
        destructive
        pending={reset.isPending}
        onConfirm={() =>
          reset.mutate(undefined, {
            onSuccess: () => {
              setConfirmReset(false);
              toast.success("Demo data reset", {
                description: "Everything is back to the original samples.",
              });
              void navigate({ to: "/dashboard" });
            },
          })
        }
      />
    </>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-background" role="status" aria-label="Loading your workspace">
      <div className="hidden w-[248px] border-r border-border bg-card p-5 lg:block">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-8 h-9 w-full" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
      <span className="sr-only">Loading your workspace…</span>
    </div>
  );
}

/** Workspace layout: requires the (simulated) sign-in and renders shared navigation. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.href });
  const editor = useRouterState({
    select: (state) => state.location.pathname.startsWith("/workflow/"),
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Redirect once: while the navigation is pending this shell stays mounted and the location
  // changes, which must not trigger another redirect.
  const redirecting = useRef(false);
  useEffect(() => {
    if (!mounted || !session.isSuccess) return;
    if (session.data) {
      redirecting.current = false;
      return;
    }
    if (redirecting.current || pathname.startsWith("/login")) return;
    redirecting.current = true;
    void navigate({ to: "/login", search: { redirect: pathname }, replace: true });
  }, [mounted, session.isSuccess, session.data, navigate, pathname]);

  if (!mounted || session.isPending || !session.data) return <ShellSkeleton />;

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-raised"
      >
        Skip to content
      </a>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden border-r border-border bg-card lg:block",
          editor ? "w-16" : "w-[248px]",
        )}
      >
        {editor ? <SidebarRail /> : <SidebarBody />}
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[272px] p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Move between the workspace sections.
          </SheetDescription>
          <SidebarBody onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className={editor ? "lg:pl-16" : "lg:pl-[248px]"}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-10">
          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </Button>
          <Link to="/dashboard" className="lg:hidden" aria-label="Sedata.AI dashboard">
            <BrandMark className="size-7" />
          </Link>
          <p className="hidden items-center gap-2 text-xs text-muted-foreground md:flex">
            <span className="size-1.5 rounded-full bg-status-completed" aria-hidden="true" />
            Simulated environment · changes are saved in this browser
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex lg:hidden">
              <Link to="/new">
                <Sparkles /> New workflow
              </Link>
            </Button>
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
