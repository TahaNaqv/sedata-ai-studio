import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  demoService,
  newAgent,
  newRun,
  newWorkflow,
  type AgentRecord,
  type DemoState,
  type RunRecord,
  type WorkflowNode,
  type WorkflowRecord,
  type WorkflowEdge,
} from "@/lib/demo-data";

interface DemoContextValue extends DemoState {
  ready: boolean;
  createWorkflow: (name: string, prompt?: string, nodes?: WorkflowNode[], edges?: WorkflowEdge[]) => WorkflowRecord;
  updateWorkflow: (id: string, update: Partial<WorkflowRecord>) => void;
  deleteWorkflow: (id: string) => void;
  addRun: (run: Omit<RunRecord, "id" | "startedAt"> & { startedAt?: string }) => RunRecord;
  saveAgent: (agent: Omit<AgentRecord, "id">, id?: string) => void;
  toggleIntegration: (id: string) => void;
  resetDemo: () => Promise<void>;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>({ workflows: [], agents: [], runs: [], testRuns: [], integrations: [] });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void demoService.load().then((loaded) => {
      if (active) {
        setState(loaded);
        setReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (ready) void demoService.save(state);
  }, [ready, state]);

  const createWorkflow = useCallback((name: string, prompt = "", nodes: WorkflowNode[] = [], edges: WorkflowEdge[] = []) => {
    const workflow = newWorkflow(name, prompt, nodes, edges);
    setState((current) => ({ ...current, workflows: [workflow, ...current.workflows] }));
    return workflow;
  }, []);

  const updateWorkflow = useCallback((id: string, update: Partial<WorkflowRecord>) => {
    setState((current) => ({
      ...current,
      workflows: current.workflows.map((workflow) => workflow.id === id ? { ...workflow, ...update, updatedAt: new Date().toISOString() } : workflow),
    }));
  }, []);

  const deleteWorkflow = useCallback((id: string) => {
    setState((current) => ({ ...current, workflows: current.workflows.filter((workflow) => workflow.id !== id) }));
  }, []);

  const addRun = useCallback((run: Omit<RunRecord, "id" | "startedAt"> & { startedAt?: string }) => {
    const saved = newRun(run);
    setState((current) => ({ ...current, runs: [saved, ...current.runs] }));
    return saved;
  }, []);

  const saveAgent = useCallback((agent: Omit<AgentRecord, "id">, id?: string) => {
    setState((current) => ({
      ...current,
      agents: id
        ? current.agents.map((existing) => existing.id === id ? { ...agent, id } : existing)
        : [newAgent(agent), ...current.agents],
    }));
  }, []);

  const toggleIntegration = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      integrations: current.integrations.map((integration) => integration.id === id ? { ...integration, connected: !integration.connected } : integration),
    }));
  }, []);

  const resetDemo = useCallback(async () => {
    const initial = await demoService.reset();
    setState(initial);
  }, []);

  const value = useMemo(() => ({ ...state, ready, createWorkflow, updateWorkflow, deleteWorkflow, addRun, saveAgent, toggleIntegration, resetDemo }), [state, ready, createWorkflow, updateWorkflow, deleteWorkflow, addRun, saveAgent, toggleIntegration, resetDemo]);
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used inside DemoProvider");
  return context;
}