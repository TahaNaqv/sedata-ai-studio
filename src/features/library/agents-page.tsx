import { Bot, Cpu, LoaderCircle, Pencil, Plus, Search } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { AgentAvatar, IntegrationLogo } from "@/components/identity";
import { agentColors, agentSwatchClass } from "@/components/agent-colors";
import {
  Card,
  EmptyState,
  ErrorState,
  FieldError,
  Page,
  PageHeader,
  Skeleton,
} from "@/components/page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Agent, Integration } from "@/domain/types";
import {
  useAgents,
  useIntegrations,
  useSaveAgent,
  useSetAgentActive,
  useWorkflows,
} from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { modelName, models } from "@/mocks/catalog";
import { ServiceError, type AgentInput } from "@/services";

const emptyAgent: AgentInput = {
  name: "",
  role: "",
  description: "",
  instructions: "",
  modelId: "claude-sonnet",
  toolIds: [],
  color: "cobalt",
  active: true,
};

export function AgentsPage() {
  const agents = useAgents();
  const integrations = useIntegrations();
  const workflows = useWorkflows();
  const setActive = useSetAgentActive();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ agent: AgentInput; id?: string } | null>(null);

  const usage = useMemo(() => {
    const counts = new Map<string, number>();
    for (const workflow of workflows.data ?? []) {
      const ids = new Set(workflow.nodes.map((node) => node.agentId).filter(Boolean));
      ids.forEach((id) => counts.set(id!, (counts.get(id!) ?? 0) + 1));
    }
    return counts;
  }, [workflows.data]);

  const filtered = (agents.data ?? []).filter((agent) => {
    const text = `${agent.name} ${agent.role} ${agent.description}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  });

  const toggle = (agent: Agent, active: boolean) =>
    setActive.mutate(
      { id: agent.id, active },
      {
        onSuccess: () =>
          toast.success(active ? `${agent.name} is active` : `${agent.name} is paused`, {
            description: active
              ? undefined
              : "Workflows that use this agent will stop at its step.",
          }),
        onError: (err) => toast.error(err.message),
      },
    );

  return (
    <Page>
      <PageHeader
        eyebrow="Library"
        title="Agents"
        description="Reusable helpers your workflows can call. Each one has a role, instructions, a model and the apps it may use."
        actions={
          <Button onClick={() => setEditing({ agent: { ...emptyAgent } })}>
            <Plus /> New agent
          </Button>
        }
      />

      <div className="relative mt-6 max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find an agent"
          aria-label="Find an agent by name or role"
          className="pl-9"
        />
      </div>

      {agents.isPending || integrations.isPending ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : agents.isError || integrations.isError ? (
        <ErrorState onRetry={() => void agents.refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bot}
          title={query ? "No agents match that search" : "No agents yet"}
          description={
            query
              ? "Try a different word, or clear the search."
              : "Create your first agent to use in workflows."
          }
        >
          {query ? (
            <Button variant="outline" onClick={() => setQuery("")}>
              Clear search
            </Button>
          ) : null}
        </EmptyState>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((agent) => {
            const tools = integrations.data.filter((item) => agent.toolIds.includes(item.id));
            const used = usage.get(agent.id) ?? 0;
            return (
              <Card
                as="li"
                key={agent.id}
                className={cn("flex flex-col p-5", !agent.active && "bg-muted/40")}
              >
                <div className="flex items-start gap-3">
                  <AgentAvatar name={agent.name} color={agent.color} size="md" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-base font-bold">{agent.name}</h2>
                    <p className="truncate text-xs text-muted-foreground">{agent.role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`active-${agent.id}`} className="sr-only">
                      {agent.active ? `Pause ${agent.name}` : `Activate ${agent.name}`}
                    </Label>
                    <Switch
                      id={`active-${agent.id}`}
                      checked={agent.active}
                      onCheckedChange={(value) => toggle(agent, value)}
                    />
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-sm leading-6 text-muted-foreground">
                  {agent.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-medium">
                    <Cpu className="size-3" aria-hidden="true" />
                    {modelName(agent.modelId)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-semibold",
                      agent.active
                        ? "bg-status-completed/10 text-status-completed"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {agent.active ? "Active" : "Paused"}
                  </span>
                  {tools.length ? (
                    <span
                      className="flex items-center gap-1"
                      role="img"
                      aria-label={`Uses ${tools.map((tool) => tool.name).join(", ")}`}
                    >
                      {tools.map((tool) => (
                        <IntegrationLogo key={tool.id} brand={tool.brand} size="sm" />
                      ))}
                    </span>
                  ) : null}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">
                    {used ? `Used in ${used} workflow${used > 1 ? "s" : ""}` : "Not used yet"}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const { id, createdAt: _created, updatedAt: _updated, ...rest } = agent;
                      setEditing({ agent: rest, id });
                    }}
                  >
                    <Pencil /> Edit
                  </Button>
                </div>
              </Card>
            );
          })}
        </ul>
      )}

      <AgentEditor
        key={editing?.id ?? (editing ? "new" : "closed")}
        state={editing}
        integrations={integrations.data ?? []}
        onClose={() => setEditing(null)}
      />
    </Page>
  );
}

type AgentField = "name" | "role" | "instructions";

function AgentEditor({
  state,
  integrations,
  onClose,
}: {
  state: { agent: AgentInput; id?: string } | null;
  integrations: Integration[];
  onClose: () => void;
}) {
  const id = useId();
  const save = useSaveAgent();
  const [form, setForm] = useState<AgentInput>(state?.agent ?? emptyAgent);
  const [errors, setErrors] = useState<Partial<Record<AgentField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const isNew = !state?.id;

  const set = <K extends keyof AgentInput>(key: K, value: AgentInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found: Partial<Record<AgentField, string>> = {};
    if (form.name.trim().length < 2) found.name = "Give the agent a name.";
    if (form.role.trim().length < 2) found.role = "Describe the agent’s role.";
    if (form.instructions.trim().length < 10) {
      found.instructions = "Write at least one clear instruction (10+ characters).";
    }
    setErrors(found);
    const first = (Object.keys(found) as AgentField[])[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    save.mutate(
      { agent: form, ...(state?.id ? { id: state.id } : {}) },
      {
        onSuccess: (agent) => {
          toast.success(isNew ? `${agent.name} added to your library` : `${agent.name} updated`);
          onClose();
        },
        onError: (err) => {
          if (err instanceof ServiceError && err.field) {
            setErrors({ [err.field]: err.message });
            document.getElementById(`${id}-${err.field}`)?.focus();
          } else setFormError(err.message);
        },
      },
    );
  };

  return (
    <Sheet open={Boolean(state)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle className="font-display">
            {isNew ? "New agent" : `Edit ${state?.agent.name}`}
          </SheetTitle>
          <SheetDescription>
            {isNew
              ? "Describe what this helper does. You can use it in any workflow."
              : "Changes apply to every workflow that uses this agent."}
          </SheetDescription>
        </SheetHeader>
        <form
          id={`${id}-form`}
          onSubmit={submit}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {formError ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {formError}
            </p>
          ) : null}
          <div className="flex items-center gap-3">
            <AgentAvatar name={form.name || "New agent"} color={form.color} size="lg" />
            <fieldset>
              <legend className="text-sm font-medium">Colour</legend>
              <div className="mt-1.5 flex gap-1.5">
                {agentColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => set("color", color)}
                    aria-label={color}
                    aria-pressed={form.color === color}
                    className={cn(
                      "size-6 rounded-full ring-offset-2 ring-offset-background transition",
                      agentSwatchClass[color],
                      form.color === color ? "ring-2 ring-foreground" : "hover:scale-110",
                    )}
                  />
                ))}
              </div>
            </fieldset>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor={`${id}-name`}>Name</Label>
              <Input
                id={`${id}-name`}
                className="mt-1.5"
                value={form.name}
                maxLength={40}
                onChange={(event) => set("name", event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${id}-name-error` : undefined}
              />
              <FieldError id={`${id}-name-error`}>{errors.name}</FieldError>
            </div>
            <div>
              <Label htmlFor={`${id}-role`}>Role</Label>
              <Input
                id={`${id}-role`}
                className="mt-1.5"
                value={form.role}
                maxLength={60}
                placeholder="e.g. Writes summaries"
                onChange={(event) => set("role", event.target.value)}
                aria-invalid={Boolean(errors.role)}
                aria-describedby={errors.role ? `${id}-role-error` : undefined}
              />
              <FieldError id={`${id}-role-error`}>{errors.role}</FieldError>
            </div>
          </div>

          <div>
            <Label htmlFor={`${id}-description`}>Short description</Label>
            <Textarea
              id={`${id}-description`}
              className="mt-1.5 min-h-16"
              value={form.description}
              maxLength={200}
              onChange={(event) => set("description", event.target.value)}
            />
          </div>

          <div>
            <Label htmlFor={`${id}-instructions`}>Instructions</Label>
            <p className="text-xs text-muted-foreground">
              What should this agent always do? Plain words are best.
            </p>
            <Textarea
              id={`${id}-instructions`}
              className="mt-1.5 min-h-28"
              value={form.instructions}
              maxLength={1200}
              onChange={(event) => set("instructions", event.target.value)}
              aria-invalid={Boolean(errors.instructions)}
              aria-describedby={errors.instructions ? `${id}-instructions-error` : undefined}
            />
            <FieldError id={`${id}-instructions-error`}>{errors.instructions}</FieldError>
          </div>

          <div>
            <Label htmlFor={`${id}-model`}>AI model</Label>
            <Select value={form.modelId} onValueChange={(value) => set("modelId", value)}>
              <SelectTrigger id={`${id}-model`} className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {models.map((model) => (
                  <SelectItem key={model.id} value={model.id}>
                    {model.name} · <span className="text-muted-foreground">{model.note}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <fieldset>
            <legend className="text-sm font-medium">Apps this agent may use</legend>
            <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
              {integrations.map((app) => {
                const checked = form.toolIds.includes(app.id);
                return (
                  <li key={app.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted/50">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) =>
                          set(
                            "toolIds",
                            value
                              ? [...form.toolIds, app.id]
                              : form.toolIds.filter((toolId) => toolId !== app.id),
                          )
                        }
                      />
                      <IntegrationLogo brand={app.brand} size="sm" />
                      <span className="flex-1 font-medium">{app.name}</span>
                      <span
                        className={cn(
                          "text-xs",
                          app.connected ? "text-status-completed" : "text-muted-foreground",
                        )}
                      >
                        {app.connected ? "Connected" : "Not connected"}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-sm">
            <span>
              <span className="block font-medium">Active</span>
              <span className="block text-xs text-muted-foreground">
                Paused agents stop workflows at their step.
              </span>
            </span>
            <Switch checked={form.active} onCheckedChange={(value) => set("active", value)} />
          </label>
        </form>
        <SheetFooter className="flex-row justify-end gap-2 border-t border-border px-6 py-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`} disabled={save.isPending}>
            {save.isPending ? <LoaderCircle className="animate-spin" /> : null}
            {isNew ? "Create agent" : "Save changes"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
