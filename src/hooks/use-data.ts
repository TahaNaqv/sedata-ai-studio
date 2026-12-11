import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Run } from "@/domain/types";
import {
  agentService,
  authService,
  db,
  generationService,
  integrationService,
  runService,
  testService,
  workflowService,
  type AgentInput,
  type NewWorkflowInput,
  type TestScenarioInput,
  type WorkflowDraft,
} from "@/services";

export const keys = {
  session: ["session"] as const,
  workflows: ["workflows"] as const,
  workflow: (id: string) => ["workflows", id] as const,
  agents: ["agents"] as const,
  integrations: ["integrations"] as const,
  runs: ["runs"] as const,
  run: (id: string) => ["runs", id] as const,
  tests: (workflowId: string) => ["tests", workflowId] as const,
};

/** Mock data changes can touch several lists at once, so refresh everything that's cached. */
function useRefreshAll() {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}

/* Session ---------------------------------------------------------------------------------- */

export function useSession() {
  return useQuery({
    queryKey: keys.session,
    queryFn: () => authService.getSession(),
    staleTime: Infinity,
  });
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      authService.login(input.email, input.password),
    onSuccess: (session) => client.setQueryData(keys.session, session),
  });
}

export function useSignup() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; email: string; password: string }) =>
      authService.signup(input.name, input.email, input.password),
    onSuccess: (session) => client.setQueryData(keys.session, session),
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => client.setQueryData(keys.session, null),
  });
}

/* Workflows -------------------------------------------------------------------------------- */

export function useWorkflows() {
  return useQuery({ queryKey: keys.workflows, queryFn: () => workflowService.list() });
}

export function useWorkflow(id: string) {
  return useQuery({ queryKey: keys.workflow(id), queryFn: () => workflowService.get(id) });
}

export function useCreateWorkflow() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: NewWorkflowInput) => workflowService.create(input),
    onSuccess: refresh,
  });
}

export function useCreateBlankWorkflow() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: () => workflowService.createBlank(), onSuccess: refresh });
}

export function useCreateFromTemplate() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (templateId: string) => workflowService.createFromTemplate(templateId),
    onSuccess: refresh,
  });
}

export function useSaveWorkflow(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { draft: WorkflowDraft; note?: string }) =>
      workflowService.save(id, input.draft, input.note),
    onSuccess: (workflow) => {
      client.setQueryData(keys.workflow(id), workflow);
      void client.invalidateQueries({ queryKey: keys.workflows, exact: true });
    },
  });
}

export function useRenameWorkflow() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { id: string; name: string }) =>
      workflowService.rename(input.id, input.name),
    onSuccess: refresh,
  });
}

export function useDuplicateWorkflow() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (id: string) => workflowService.duplicate(id),
    onSuccess: refresh,
  });
}

export function useDeleteWorkflow() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (id: string) => workflowService.remove(id),
    onSuccess: refresh,
  });
}

export function useRestoreVersion(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (versionId: string) => workflowService.restoreVersion(id, versionId),
    onSuccess: (workflow) => {
      client.setQueryData(keys.workflow(id), workflow);
      void client.invalidateQueries({ queryKey: keys.workflows, exact: true });
    },
  });
}

export function useGenerateWorkflow() {
  return useMutation({ mutationFn: (prompt: string) => generationService.generate(prompt) });
}

/* Agents and integrations ------------------------------------------------------------------ */

export function useAgents() {
  return useQuery({ queryKey: keys.agents, queryFn: () => agentService.list() });
}

export function useSaveAgent() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { agent: AgentInput; id?: string }) =>
      agentService.save(input.agent, input.id),
    onSuccess: refresh,
  });
}

export function useSetAgentActive() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { id: string; active: boolean }) =>
      agentService.setActive(input.id, input.active),
    onSuccess: refresh,
  });
}

export function useIntegrations() {
  return useQuery({ queryKey: keys.integrations, queryFn: () => integrationService.list() });
}

export function useConnectIntegration() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (id: string) => integrationService.connect(id),
    onSuccess: refresh,
  });
}

export function useDisconnectIntegration() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (id: string) => integrationService.disconnect(id),
    onSuccess: refresh,
  });
}

/* Runs and tests --------------------------------------------------------------------------- */

export function useRuns() {
  return useQuery({ queryKey: keys.runs, queryFn: () => runService.list() });
}

export function useRun(id: string) {
  return useQuery({ queryKey: keys.run(id), queryFn: () => runService.get(id) });
}

export function useRecordRun() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: (run: Run) => runService.record(run), onSuccess: refresh });
}

export function useTests(workflowId: string) {
  return useQuery({
    queryKey: keys.tests(workflowId),
    queryFn: () => testService.list(workflowId),
  });
}

export function useSaveTest(workflowId: string) {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { test: TestScenarioInput; id?: string }) =>
      testService.save(workflowId, input.test, input.id),
    onSuccess: refresh,
  });
}

export function useDeleteTest() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: (id: string) => testService.remove(id), onSuccess: refresh });
}

export function useRunTest() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: (id: string) => testService.run(id), onSuccess: refresh });
}

/* Demo ------------------------------------------------------------------------------------- */

export function useResetDemo() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      db.reset();
    },
    onSuccess: refresh,
  });
}
