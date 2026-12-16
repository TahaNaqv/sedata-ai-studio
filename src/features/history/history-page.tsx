import { Link } from "@tanstack/react-router";
import { Activity, FlaskConical, MousePointerClick, Search } from "lucide-react";
import { useState } from "react";

import { Card, EmptyState, ErrorState, LoadingRows, Page, PageHeader } from "@/components/page";
import { RunStatusBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRuns } from "@/hooks/use-data";
import { formatDateTime, formatDuration, formatRelative, plural } from "@/lib/format";

export function HistoryPage() {
  const runs = useRuns();
  const [query, setQuery] = useState("");
  const all = runs.data ?? [];
  const filtered = all.filter((run) =>
    run.workflowName.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <Page>
      <PageHeader
        eyebrow="Monitoring"
        title="Run history"
        description="Every run is kept here — what each agent did, how long it took, and what to fix if something failed."
      />

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by workflow name"
              aria-label="Search runs by workflow name"
              className="h-9 pl-9"
            />
          </div>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {runs.data ? plural(filtered.length, "run") : ""}
          </p>
        </div>

        {runs.isPending ? (
          <LoadingRows rows={6} label="Loading runs" />
        ) : runs.isError ? (
          <ErrorState onRetry={() => void runs.refetch()} />
        ) : all.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No runs yet"
            description="Open a workflow, go to the Run tab and press Start. Each run will appear here."
          >
            <Button asChild>
              <Link to="/dashboard">Go to your workflows</Link>
            </Button>
          </EmptyState>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Search} title="No runs match that name">
            <Button variant="outline" onClick={() => setQuery("")}>
              Clear search
            </Button>
          </EmptyState>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Workflow
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Started by
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Started
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Duration
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Turns
                  </th>
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((run) => (
                  <tr key={run.id} className="relative transition-colors hover:bg-muted/50">
                    <td className="max-w-0 px-5 py-3">
                      <Link
                        to="/history/$runId"
                        params={{ runId: run.id }}
                        className="block truncate font-semibold hover:text-primary"
                      >
                        {run.workflowName}
                      </Link>
                      <span className="block truncate text-xs text-muted-foreground">
                        {run.input}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        {run.trigger === "test" ? (
                          <FlaskConical className="size-3.5" aria-hidden="true" />
                        ) : (
                          <MousePointerClick className="size-3.5" aria-hidden="true" />
                        )}
                        {run.trigger === "test" ? `Test: ${run.testName ?? "saved test"}` : "You"}
                      </span>
                    </td>
                    <td
                      className="whitespace-nowrap px-3 py-3 text-muted-foreground"
                      title={formatDateTime(run.startedAt)}
                    >
                      {formatRelative(run.startedAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-muted-foreground">
                      {formatDuration(run.durationMs)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-muted-foreground">
                      {run.turnsUsed}/{run.turnLimit}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <RunStatusBadge status={run.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  );
}
