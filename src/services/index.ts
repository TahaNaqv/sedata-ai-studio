/**
 * Service layer (NFR-08). Screens only talk to these services, through the hooks in
 * `src/hooks/use-data.ts`. In Phase 1 they are backed by an in-browser mock database; a real
 * backend can replace each function without changing the screens.
 */
export { authService } from "@/services/auth-service";
export { workflowService } from "@/services/workflow-service";
export type { NewWorkflowInput, WorkflowDraft } from "@/services/workflow-service";
export { agentService, integrationService } from "@/services/library-service";
export type { AgentInput } from "@/services/library-service";
export { generationService, runService, testService } from "@/services/run-service";
export type { RunnableWorkflow, TestScenarioInput } from "@/services/run-service";
export { db, ServiceError } from "@/services/mock-db";
