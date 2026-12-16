import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Bot,
  Copy,
  FilePlus2,
  LayoutTemplate,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  PlugZap,
  Shapes,
  Sparkles,
  Trash2,
  Workflow as WorkflowIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  FieldError,
  LoadingRows,
  Page,
  PageHeader,
  StatTile,
} from "@/components/page";
import { RunStatusBadge, WorkflowStatusBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Workflow } from "@/domain/types";
import {
  useAgents,
  useCreateBlankWorkflow,
  useDeleteWorkflow,
  useDuplicateWorkflow,
  useIntegrations,
  useRenameWorkflow,
  useRuns,
  useSession,
  useWorkflows,
} from "@/hooks/use-data";
import { formatDateTime, formatDuration, formatRelative, plural } from "@/lib/format";
import { examplePrompts } from "@/mocks/scenarios";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function DashboardPage() {
  const session = useSession();
  const workflows = useWorkflows();
  const runs = useRuns();
  const agents = useAgents();
  const integrations = useIntegrations();
  const createBlank = useCreateBlankWorkflow();
  const navigate = useNavigate();

  const firstName = session.data?.name.split(" ")[0] ?? "there";
  const runList = runs.data ?? [];
  const completed = runList.filter((run) => run.status === "completed").length;
  const successRate = runList.length ? Math.round((completed / runList.length) * 100) : 0;

  const newBlank = () =>
    createBlank.mutate(undefined, {
      onSuccess: (workflow) =>
        void navigate({
          to: "/workflow/$id",
          params: { id: workflow.id },
          search: { tab: "build" },
        }),
      onError: (error) => toast.error(error.message),
    });

  return (
    <Page>
      <PageHeader
        eyebrow="Workspace"
        title={`${greeting()}, ${firstName}`}
        description="Pick up a workflow, start a new one from a sentence, or review how recent runs went."
        actions={
          <>
            <Button variant="outline" onClick={newBlank} disabled={createBlank.isPending}>
              {createBlank.isPending ? <LoaderCircle className="animate-spin" /> : <FilePlus2 />}
              Blank workflow
            </Button>
            <Button asChild>
              <Link to="/new">
                <Sparkles /> New from a prompt
              </Link>
            </Button>
          </>
        }
      />

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile
          label="Workflows"
          value={workflows.data?.length ?? "—"}
          hint={`${workflows.data?.filter((item) => item.status === "ready").length ?? 0} ready to run`}
          icon={WorkflowIcon}
        />
        <StatTile
          label="Runs"
          value={runs.data ? runList.length : "—"}
          hint={runList.length ? `${successRate}% completed` : "No runs yet"}
          icon={Activity}
          tone="teal"
        />
        <StatTile
          label="Active agents"
          value={agents.data ? agents.data.filter((agent) => agent.active).length : "—"}
          hint={agents.data ? `of ${agents.data.length} in your library` : undefined}
          icon={Bot}
          tone="violet"
        />
        <StatTile
          label="Connected apps"
          value={
            integrations.data ? integrations.data.filter((item) => item.connected).length : "—"
          }
          hint={
            integrations.data
              ? `${integrations.data.filter((item) => !item.connected).length} not connected`
              : undefined
          }
          icon={PlugZap}
          tone="coral"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <WorkflowTable
          workflows={workflows.data}
          loading={workflows.isPending}
          error={workflows.isError}
          onRetry={() => void workflows.refetch()}
        />

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Recent runs"
              actions={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/history">
                    All runs <ArrowRight />
                  </Link>
                </Button>
              }
            />
            {runs.isPending ? (
              <LoadingRows rows={4} label="Loading runs" />
            ) : runList.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No runs yet"
                description="Open a workflow and press Run."
              />
            ) : (
              <ul className="divide-y divide-border">
                {runList.slice(0, 5).map((run) => (
                  <li key={run.id}>
                    <Link
                      to="/history/$runId"
                      params={{ runId: run.id }}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/60"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {run.workflowName}
                        </span>
                        <span
                          className="block text-xs text-muted-foreground"
                          title={formatDateTime(run.startedAt)}
                        >
                          {formatRelative(run.startedAt)} · {formatDuration(run.durationMs)}
                          {run.trigger === "test" ? " · Test" : ""}
                        </span>
                      </span>
                      <RunStatusBadge status={run.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-bold">Start from an idea</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Click one to open it in the prompt screen.
            </p>
            <ul className="mt-4 space-y-2">
              {examplePrompts.map((example) => (
                <li key={example.prompt}>
                  <Link
                    to="/new"
                    search={{ prompt: example.prompt }}
                    className="group flex items-start gap-3 rounded-lg border border-border px-3 py-2.5 text-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {example.audience}
                      </span>
                      {example.prompt}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to="/templates">
                <LayoutTemplate /> Browse templates
              </Link>
            </Button>
          </Card>
        </div>
      </div>
    </Page>
  );
}

function WorkflowTable({
  workflows,
  loading,
  error,
  onRetry,
}: {
  workflows: Workflow[] | undefined;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const [renaming, setRenaming] = useState<Workflow | null>(null);
  const [deleting, setDeleting] = useState<Workflow | null>(null);
  const duplicate = useDuplicateWorkflow();
  const remove = useDeleteWorkflow();

  return (
    <Card>
      <CardHeader
        title="Your workflows"
        description={workflows ? plural(workflows.length, "workflow") : undefined}
      />
      {loading ? (
        <LoadingRows rows={5} label="Loading workflows" />
      ) : error ? (
        <ErrorState onRetry={onRetry} />
      ) : !workflows?.length ? (
        <EmptyState
          icon={Shapes}
          title="Describe your first task"
          description="Write what you need in a sentence and Sedata.AI will draft a workflow of agents for you."
        >
          {examplePrompts.slice(0, 2).map((example) => (
            <Button key={example.prompt} asChild variant="outline" size="sm">
              <Link to="/new" search={{ prompt: example.prompt }}>
                {example.prompt}
              </Link>
            </Button>
          ))}
          <Button asChild size="sm">
            <Link to="/new">
              <Sparkles /> Start from a prompt
            </Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th scope="col" className="w-[46%] px-5 py-2.5 font-medium">
                  Name
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Steps
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Last edited
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Status
                </th>
                <th scope="col" className="w-12 px-3 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {workflows.map((workflow) => (
                <tr key={workflow.id} className="group transition-colors hover:bg-muted/50">
                  <td className="max-w-0 px-5 py-3">
                    <Link
                      to="/workflow/$id"
                      params={{ id: workflow.id }}
                      search={{ tab: "build" }}
                      className="block truncate font-semibold text-foreground hover:text-primary"
                    >
                      {workflow.name}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">
                      {workflow.prompt || "Built from scratch"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums text-muted-foreground">
                    {workflow.nodes.length}
                  </td>
                  <td
                    className="whitespace-nowrap px-3 py-3 text-muted-foreground"
                    title={formatDateTime(workflow.updatedAt)}
                  >
                    {formatRelative(workflow.updatedAt)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <WorkflowStatusBadge status={workflow.status} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${workflow.name}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem asChild>
                          <Link
                            to="/workflow/$id"
                            params={{ id: workflow.id }}
                            search={{ tab: "build" }}
                          >
                            <Shapes /> Open
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setRenaming(workflow)}>
                          <Pencil /> Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            duplicate.mutate(workflow.id, {
                              onSuccess: (copy) => toast.success(`Duplicated as “${copy.name}”`),
                              onError: (err) => toast.error(err.message),
                            })
                          }
                        >
                          <Copy /> Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => setDeleting(workflow)}
                        >
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <RenameDialog workflow={renaming} onClose={() => setRenaming(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.name ?? ""}”?`}
        description="The workflow, its versions and its saved tests will be removed. Past runs stay in history. This can’t be undone."
        confirmLabel="Delete workflow"
        destructive
        pending={remove.isPending}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast.success(`Deleted “${deleting.name}”`);
              setDeleting(null);
            },
            onError: (err) => toast.error(err.message),
          });
        }}
      />
    </Card>
  );
}

function RenameDialog({ workflow, onClose }: { workflow: Workflow | null; onClose: () => void }) {
  const rename = useRenameWorkflow();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);

  // Reset the field each time a different workflow is opened.
  if (workflow && workflow.id !== lastId) {
    setLastId(workflow.id);
    setName(workflow.name);
    setError(null);
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!workflow) return;
    if (name.trim().length < 2) {
      setError("Give the workflow a name of at least 2 characters.");
      return;
    }
    rename.mutate(
      { id: workflow.id, name },
      {
        onSuccess: () => {
          toast.success("Workflow renamed");
          setLastId(null);
          onClose();
        },
        onError: (err) => setError(err.message),
      },
    );
  };

  return (
    <Dialog
      open={Boolean(workflow)}
      onOpenChange={(open) => {
        if (!open) {
          setLastId(null);
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle className="font-display">Rename workflow</DialogTitle>
            <DialogDescription>Choose a name you’ll recognise on the dashboard.</DialogDescription>
          </DialogHeader>
          <div className="my-5">
            <Label htmlFor="rename-workflow">Name</Label>
            <Input
              id="rename-workflow"
              className="mt-1.5"
              value={name}
              maxLength={80}
              autoFocus
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "rename-workflow-error" : undefined}
            />
            <FieldError id="rename-workflow-error">{error}</FieldError>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={rename.isPending}>
              {rename.isPending ? <LoaderCircle className="animate-spin" /> : null}
              Save name
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
