import {
  GitCompareArrows,
  History,
  LoaderCircle,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
} from "lucide-react";
import { useMemo, useState } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReadOnlyFlow } from "@/components/workflow/read-only-flow";
import { diffGraphs, type DiffState } from "@/domain/graph";
import type { Agent, Integration, Workflow, WorkflowVersion } from "@/domain/types";
import { formatDateTime, formatRelative, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

export function VersionsTab({
  workflow,
  agents,
  integrations,
  dirty,
  restoring,
  onRestore,
}: {
  workflow: Workflow;
  agents: Agent[];
  integrations: Integration[];
  dirty: boolean;
  restoring: boolean;
  onRestore: (version: WorkflowVersion, onDone: () => void) => void;
}) {
  const versions = workflow.versions;
  const latest = versions[0];
  const [selectedId, setSelectedId] = useState(versions[1]?.id ?? versions[0]?.id ?? "");
  const [compareId, setCompareId] = useState(latest?.id ?? "");
  const [confirming, setConfirming] = useState(false);

  const selected = versions.find((version) => version.id === selectedId) ?? versions[0];
  const compareWith = versions.find((version) => version.id === compareId) ?? latest;

  const diff = useMemo(
    () => (selected && compareWith ? diffGraphs(selected, compareWith) : null),
    [selected, compareWith],
  );

  if (!selected || !compareWith || !diff || !latest) {
    return (
      <EmptyState
        icon={History}
        title="No saved versions yet"
        description="Each time you save in Build, a version is kept here so you can compare and restore it."
      />
    );
  }

  const beforeDiff = new Map<string, DiffState>();
  const afterDiff = new Map<string, DiffState>();
  for (const item of diff.nodes) {
    if (item.state === "removed") beforeDiff.set(item.node.id, "removed");
    if (item.state === "added") afterDiff.set(item.node.id, "added");
    if (item.state === "changed") {
      beforeDiff.set(item.node.id, "changed");
      afterDiff.set(item.node.id, "changed");
    }
  }
  const removedEdges = new Set(diff.removedEdges.map((edge) => edge.id));
  const addedEdges = new Set(diff.addedEdges.map((edge) => edge.id));
  const same = selected.id === compareWith.id;
  const noChanges =
    !same &&
    diff.summary.added + diff.summary.removed + diff.summary.changed + diff.summary.connections ===
      0 &&
    diff.settingsChanges.length === 0;

  return (
    <div className="grid h-full min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-[300px_minmax(0,1fr)] lg:overflow-hidden">
      <aside
        className="border-b border-border bg-card lg:overflow-y-auto lg:border-b-0 lg:border-r"
        aria-label="Saved versions"
      >
        <div className="px-5 pb-2 pt-5">
          <h2 className="font-display text-base font-bold">Versions</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {plural(versions.length, "saved version")}. Pick one to compare.
          </p>
        </div>
        <ol className="relative space-y-1 px-3 pb-4">
          {versions.map((version, index) => {
            const active = version.id === selected.id;
            return (
              <li key={version.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(version.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                    active ? "bg-primary/8 ring-1 ring-primary/20" : "hover:bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1 flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                      index === 0
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground ring-1 ring-border",
                    )}
                  >
                    v{version.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-semibold">Version {version.number}</span>
                      {index === 0 ? (
                        <span className="rounded-full bg-status-completed/10 px-1.5 py-0.5 text-[10px] font-semibold text-status-completed">
                          Current
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {version.note}
                    </span>
                    <span
                      className="mt-0.5 block text-[11px] text-muted-foreground"
                      title={formatDateTime(version.createdAt)}
                    >
                      {formatRelative(version.createdAt)} · {plural(version.nodes.length, "step")}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      <section className="flex min-h-0 flex-col" aria-label="Compare versions">
        <div className="flex flex-col gap-3 border-b border-border bg-card px-5 py-4 xl:flex-row xl:items-center">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
            <GitCompareArrows className="size-4 text-primary" aria-hidden="true" />
            <span className="font-semibold">Version {selected.number}</span>
            <span className="text-muted-foreground">compared with</span>
            <Label htmlFor="compare-with" className="sr-only">
              Compare with
            </Label>
            <Select value={compareWith.id} onValueChange={setCompareId}>
              <SelectTrigger id="compare-with" className="h-8 w-auto min-w-44 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {versions.map((version, index) => (
                  <SelectItem key={version.id} value={version.id}>
                    Version {version.number}
                    {index === 0 ? " (current)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() => setConfirming(true)}
            disabled={selected.id === latest.id || restoring}
            variant={selected.id === latest.id ? "outline" : "default"}
          >
            {restoring ? <LoaderCircle className="animate-spin" /> : <RotateCcw />}
            {selected.id === latest.id
              ? "This is the current version"
              : `Restore version ${selected.number}`}
          </Button>
        </div>

        <div
          className="flex flex-wrap gap-2 border-b border-border bg-subtle px-5 py-2.5 text-xs"
          aria-live="polite"
        >
          {same ? (
            <span className="text-muted-foreground">Choose a different version to compare.</span>
          ) : noChanges ? (
            <span className="text-muted-foreground">No step changes between these versions.</span>
          ) : (
            <>
              <SummaryChip
                icon={Plus}
                tone="text-status-completed"
                label={`${diff.summary.added} added`}
              />
              <SummaryChip
                icon={Minus}
                tone="text-status-failed"
                label={`${diff.summary.removed} removed`}
              />
              <SummaryChip
                icon={Pencil}
                tone="text-status-running"
                label={`${diff.summary.changed} changed`}
              />
              <SummaryChip
                icon={GitCompareArrows}
                tone="text-muted-foreground"
                label={plural(diff.summary.connections, "connection change")}
              />
              {diff.settingsChanges.map((change) => (
                <span
                  key={change}
                  className="rounded-full bg-card px-2.5 py-1 font-medium ring-1 ring-border"
                >
                  {change}
                </span>
              ))}
            </>
          )}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-px bg-border lg:grid-rows-2 2xl:grid-cols-2 2xl:grid-rows-1">
          <div className="relative h-[300px] bg-background lg:h-auto lg:min-h-[220px]">
            <span className="absolute left-3 top-3 z-10 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold shadow-card ring-1 ring-border">
              Version {selected.number} · before
            </span>
            <ReadOnlyFlow
              label={`Version ${selected.number}`}
              nodes={selected.nodes}
              edges={selected.edges}
              agents={agents}
              integrations={integrations}
              diff={beforeDiff}
              edgeClass={(edge) => (removedEdges.has(edge.id) ? "edge-removed" : undefined)}
              controls={false}
            />
          </div>
          <div className="relative h-[300px] bg-background lg:h-auto lg:min-h-[220px]">
            <span className="absolute left-3 top-3 z-10 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold shadow-card ring-1 ring-border">
              Version {compareWith.number} · after
            </span>
            <ReadOnlyFlow
              label={`Version ${compareWith.number}`}
              nodes={compareWith.nodes}
              edges={compareWith.edges}
              agents={agents}
              integrations={integrations}
              diff={afterDiff}
              edgeClass={(edge) => (addedEdges.has(edge.id) ? "edge-added" : undefined)}
              controls={false}
            />
          </div>
        </div>

        {!same && !noChanges ? (
          <div className="max-h-44 overflow-y-auto border-t border-border bg-card px-5 py-3">
            <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
              {diff.nodes
                .filter((item) => item.state !== "same")
                .map((item) => (
                  <li key={`${item.state}-${item.node.id}`} className="flex items-start gap-2">
                    <span
                      className={cn(
                        "mt-0.5 rounded px-1.5 py-px text-[10px] font-bold uppercase",
                        item.state === "added" && "bg-status-completed/12 text-status-completed",
                        item.state === "removed" && "bg-status-failed/12 text-status-failed",
                        item.state === "changed" && "bg-status-running/12 text-status-running",
                      )}
                    >
                      {item.state}
                    </span>
                    <span>
                      <span className="font-semibold">{item.node.title}</span>
                      {item.changes.length ? (
                        <span className="text-muted-foreground"> — {item.changes.join(", ")}</span>
                      ) : null}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Restore version ${selected.number}?`}
        description={
          <>
            The workflow will go back to version {selected.number}. Nothing is deleted — the
            restored copy is saved as version {latest.number + 1}, and version {latest.number} stays
            in the history.
            {dirty ? (
              <span className="mt-2 block font-semibold text-status-failed">
                Your unsaved changes in Build will be discarded.
              </span>
            ) : null}
          </>
        }
        confirmLabel={`Restore version ${selected.number}`}
        pending={restoring}
        onConfirm={() =>
          onRestore(selected, () => {
            setConfirming(false);
            setSelectedId(selected.id);
            setCompareId("");
          })
        }
      />
    </div>
  );
}

function SummaryChip({
  icon: Icon,
  tone,
  label,
}: {
  icon: typeof Plus;
  tone: string;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-semibold ring-1 ring-border">
      <Icon className={cn("size-3", tone)} aria-hidden="true" />
      {label}
    </span>
  );
}
