import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  LoaderCircle,
  Pencil,
  Play,
  PlayCircle,
  Plus,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Card, EmptyState, ErrorState, FieldError, LoadingRows } from "@/components/page";
import { TestResultBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { checkKindLabel, describeCheck } from "@/domain/testing";
import type { Integration, TestCheck, TestResult, TestScenario, Workflow } from "@/domain/types";
import { useDeleteTest, useRunTest, useSaveTest, useTests } from "@/hooks/use-data";
import { formatRelative } from "@/lib/format";
import { ServiceError } from "@/services";

export function TestsTab({
  workflow,
  integrations,
  dirty,
}: {
  workflow: Workflow;
  integrations: Integration[];
  dirty: boolean;
}) {
  const tests = useTests(workflow.id);
  const runTest = useRunTest();
  const deleteTest = useDeleteTest();
  const [editing, setEditing] = useState<TestScenario | "new" | null>(null);
  const [removing, setRemoving] = useState<TestScenario | null>(null);
  const [runningIds, setRunningIds] = useState<string[]>([]);

  const scenarios = tests.data?.scenarios ?? [];
  const results = tests.data?.results ?? [];
  const latest = (id: string) => results.find((result) => result.scenarioId === id);

  const run = async (scenario: TestScenario) => {
    setRunningIds((ids) => [...ids, scenario.id]);
    try {
      const result = await runTest.mutateAsync(scenario.id);
      if (result.passed) toast.success(`“${scenario.name}” passed`);
      else
        toast.error(`“${scenario.name}” failed`, {
          description: "Open the test to see which check failed.",
        });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The test couldn’t run.");
    } finally {
      setRunningIds((ids) => ids.filter((id) => id !== scenario.id));
    }
  };

  const runAll = async () => {
    for (const scenario of scenarios) await run(scenario);
  };

  const passedCount = scenarios.filter((scenario) => latest(scenario.id)?.passed).length;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Saved tests</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
              Save an input with the result you expect, then replay it any time. Each check shows
              exactly why it passed or failed.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={!scenarios.length || runningIds.length > 0}
              onClick={() => void runAll()}
            >
              <PlayCircle /> Run all
            </Button>
            <Button onClick={() => setEditing("new")}>
              <Plus /> New test
            </Button>
          </div>
        </div>

        {dirty ? (
          <p className="flex items-start gap-2 rounded-lg bg-status-running/8 px-3 py-2 text-xs leading-5 ring-1 ring-status-running/25">
            <TriangleAlert
              className="mt-0.5 size-3.5 shrink-0 text-status-running"
              aria-hidden="true"
            />
            Tests run against the saved workflow. Save your changes in Build to test them.
          </p>
        ) : null}

        {scenarios.length ? (
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {passedCount} of {scenarios.length}
            </span>{" "}
            tests passed on their last run.
          </p>
        ) : null}

        {tests.isPending ? (
          <Card>
            <LoadingRows rows={3} label="Loading tests" />
          </Card>
        ) : tests.isError ? (
          <Card>
            <ErrorState onRetry={() => void tests.refetch()} />
          </Card>
        ) : scenarios.length === 0 ? (
          <Card>
            <EmptyState
              icon={ClipboardCheck}
              title="No saved tests yet"
              description="Create a test to check that this workflow keeps giving the result you expect — for example, that it finishes within the turn limit and uses the right app."
            >
              <Button onClick={() => setEditing("new")}>
                <Plus /> Create your first test
              </Button>
            </EmptyState>
          </Card>
        ) : (
          <ul className="space-y-3">
            {scenarios.map((scenario) => (
              <TestCard
                key={scenario.id}
                scenario={scenario}
                result={latest(scenario.id)}
                integrations={integrations}
                running={runningIds.includes(scenario.id)}
                onRun={() => void run(scenario)}
                onEdit={() => setEditing(scenario)}
                onDelete={() => setRemoving(scenario)}
              />
            ))}
          </ul>
        )}
      </div>

      {editing ? (
        <TestEditor
          workflowId={workflow.id}
          scenario={editing === "new" ? null : editing}
          defaultInput={workflow.sampleInput}
          integrations={integrations}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Delete this test?"
        description={`“${removing?.name ?? ""}” and its results will be removed. Run history is kept.`}
        confirmLabel="Delete test"
        destructive
        pending={deleteTest.isPending}
        onConfirm={() =>
          removing &&
          deleteTest.mutate(removing.id, {
            onSuccess: () => {
              toast.success("Test deleted");
              setRemoving(null);
            },
          })
        }
      />
    </div>
  );
}

function TestCard({
  scenario,
  result,
  integrations,
  running,
  onRun,
  onEdit,
  onDelete,
}: {
  scenario: TestScenario;
  result: TestResult | undefined;
  integrations: Integration[];
  running: boolean;
  onRun: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Card as="li" className="overflow-hidden">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[15px] font-bold">{scenario.name}</h3>
            {running ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-running">
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" /> Running…
              </span>
            ) : result ? (
              <TestResultBadge passed={result.passed} />
            ) : (
              <span className="text-xs text-muted-foreground">Not run yet</span>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
            <span className="font-semibold text-foreground">Input: </span>
            {scenario.input}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Button size="sm" onClick={onRun} disabled={running}>
            <Play /> Run
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Edit ${scenario.name}`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete ${scenario.name}`}
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="border-t border-border bg-subtle px-4 py-3">
        {result ? (
          <>
            <ul className="grid gap-2 sm:grid-cols-2">
              {result.checks.map((check) => (
                <li key={check.checkId} className="flex items-start gap-2 text-xs leading-5">
                  {check.passed ? (
                    <CircleCheck
                      className="mt-0.5 size-4 shrink-0 text-status-completed"
                      aria-hidden="true"
                    />
                  ) : (
                    <CircleX
                      className="mt-0.5 size-4 shrink-0 text-status-failed"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    <span className="sr-only">{check.passed ? "Passed: " : "Failed: "}</span>
                    <span className="font-semibold">{check.label}</span>
                    <span className="block text-muted-foreground">{check.reason}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <span>Last run {formatRelative(result.ranAt)}</span>
              <Link
                to="/history/$runId"
                params={{ runId: result.runId }}
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                View run <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
          </>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {scenario.checks.map((check) => (
              <li
                key={check.id}
                className="rounded-full bg-card px-2.5 py-1 text-[11px] font-medium ring-1 ring-border"
              >
                {describeCheck(check, integrations)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

const checkKinds: TestCheck["kind"][] = [
  "completes",
  "within-turns",
  "output-includes",
  "uses-tool",
];

function TestEditor({
  workflowId,
  scenario,
  defaultInput,
  integrations,
  onClose,
}: {
  workflowId: string;
  scenario: TestScenario | null;
  defaultInput: string;
  integrations: Integration[];
  onClose: () => void;
}) {
  const save = useSaveTest(workflowId);
  const [name, setName] = useState(scenario?.name ?? "");
  const [input, setInput] = useState(scenario?.input ?? defaultInput);
  const [checks, setChecks] = useState<TestCheck[]>(
    scenario?.checks ?? [
      { id: "new-1", kind: "completes" },
      { id: "new-2", kind: "within-turns", value: "6" },
    ],
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const updateCheck = (id: string, patch: Partial<TestCheck>) =>
    setChecks((current) =>
      current.map((check) => (check.id === id ? { ...check, ...patch } : check)),
    );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 3) nextErrors["name"] = "Give the test a short name.";
    if (input.trim().length < 5) nextErrors["input"] = "Add the input this test should use.";
    if (!checks.length) nextErrors["checks"] = "Add at least one check.";
    if (checks.some((check) => check.kind !== "completes" && !check.value?.trim())) {
      nextErrors["checks"] = "Fill in a value for each check.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    save.mutate(
      {
        test: {
          name,
          input,
          checks: checks.map((check) => ({
            ...check,
            id: check.id.startsWith("new-") ? "" : check.id,
          })),
        },
        ...(scenario ? { id: scenario.id } : {}),
      },
      {
        onSuccess: () => {
          toast.success(scenario ? "Test updated" : "Test saved", {
            description: "Run it to see the result.",
          });
          onClose();
        },
        onError: (error) => {
          if (error instanceof ServiceError && error.field)
            setErrors({ [error.field]: error.message });
          else toast.error(error.message);
        },
      },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display">{scenario ? "Edit test" : "New test"}</DialogTitle>
          <DialogDescription>Choose an input and the checks that must pass.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="test-name">Test name</Label>
            <Input
              id="test-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Laptop under budget"
              aria-invalid={Boolean(errors["name"])}
              aria-describedby={errors["name"] ? "test-name-error" : undefined}
            />
            <FieldError id="test-name-error">{errors["name"]}</FieldError>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="test-input">Input</Label>
            <Textarea
              id="test-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              rows={3}
              aria-invalid={Boolean(errors["input"])}
              aria-describedby={errors["input"] ? "test-input-error" : undefined}
            />
            <FieldError id="test-input-error">{errors["input"]}</FieldError>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Checks</legend>
            <ul className="space-y-2">
              {checks.map((check, index) => (
                <li
                  key={check.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg bg-subtle p-2 ring-1 ring-border"
                >
                  <Select
                    value={check.kind}
                    onValueChange={(kind) => {
                      const nextKind = kind as TestCheck["kind"];
                      updateCheck(check.id, {
                        kind: nextKind,
                        ...(nextKind === "within-turns"
                          ? { value: "6" }
                          : nextKind === "uses-tool"
                            ? { value: integrations[0]?.id ?? "" }
                            : { value: "" }),
                      });
                    }}
                  >
                    <SelectTrigger
                      aria-label={`Check ${index + 1} type`}
                      className="h-8 min-w-0 flex-1 bg-card text-xs"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {checkKinds.map((kind) => (
                        <SelectItem key={kind} value={kind}>
                          {checkKindLabel[kind]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {check.kind === "within-turns" ? (
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      aria-label="Maximum turns"
                      value={check.value ?? ""}
                      onChange={(event) => updateCheck(check.id, { value: event.target.value })}
                      className="h-8 w-20 bg-card text-xs"
                    />
                  ) : null}
                  {check.kind === "output-includes" ? (
                    <Input
                      aria-label="Word or phrase"
                      placeholder="Word or phrase"
                      value={check.value ?? ""}
                      onChange={(event) => updateCheck(check.id, { value: event.target.value })}
                      className="h-8 w-40 bg-card text-xs"
                    />
                  ) : null}
                  {check.kind === "uses-tool" ? (
                    <Select
                      value={check.value ?? ""}
                      onValueChange={(value) => updateCheck(check.id, { value })}
                    >
                      <SelectTrigger aria-label="App" className="h-8 w-40 bg-card text-xs">
                        <SelectValue placeholder="Choose an app" />
                      </SelectTrigger>
                      <SelectContent>
                        {integrations.map((integration) => (
                          <SelectItem key={integration.id} value={integration.id}>
                            {integration.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove check ${index + 1}`}
                    onClick={() =>
                      setChecks((current) => current.filter((item) => item.id !== check.id))
                    }
                  >
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setChecks((current) => [
                  ...current,
                  { id: `new-${Date.now()}`, kind: "output-includes", value: "" },
                ])
              }
            >
              <Plus /> Add a check
            </Button>
            <FieldError id="test-checks-error">{errors["checks"]}</FieldError>
          </fieldset>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <LoaderCircle className="animate-spin" /> : null}
              {scenario ? "Save changes" : "Save test"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
