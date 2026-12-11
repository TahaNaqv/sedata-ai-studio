import { makeId } from "@/domain/graph";
import type { Agent, Integration } from "@/domain/types";
import { db, latency, ServiceError } from "@/services/mock-db";

export type AgentInput = Omit<Agent, "id" | "createdAt" | "updatedAt">;

export const agentService = {
  async list(): Promise<Agent[]> {
    await latency();
    return db.read((data) => data.agents);
  },

  async save(input: AgentInput, id?: string): Promise<Agent> {
    await latency(260, 460);
    const name = input.name.trim();
    if (name.length < 2) throw new ServiceError("Give the agent a name.", "name");
    if (input.role.trim().length < 2) throw new ServiceError("Describe the agent’s role.", "role");
    if (input.instructions.trim().length < 10) {
      throw new ServiceError(
        "Write at least one clear instruction (10+ characters).",
        "instructions",
      );
    }
    const duplicate = db.read((data) =>
      data.agents.some(
        (agent) => agent.id !== id && agent.name.toLowerCase() === name.toLowerCase(),
      ),
    );
    if (duplicate) throw new ServiceError("You already have an agent with this name.", "name");

    const now = new Date().toISOString();
    const clean = {
      ...input,
      name,
      role: input.role.trim(),
      description: input.description.trim() || input.role.trim(),
      instructions: input.instructions.trim(),
    };
    return db.write((data) => {
      if (id) {
        const index = data.agents.findIndex((agent) => agent.id === id);
        const existing = data.agents[index];
        if (!existing) throw new ServiceError("This agent no longer exists.");
        const updated: Agent = { ...existing, ...clean, updatedAt: now };
        data.agents[index] = updated;
        return updated;
      }
      const created: Agent = { ...clean, id: makeId("agent"), createdAt: now, updatedAt: now };
      data.agents.unshift(created);
      return created;
    });
  },

  async setActive(id: string, active: boolean): Promise<Agent> {
    await latency(160, 260);
    return db.write((data) => {
      const agent = data.agents.find((item) => item.id === id);
      if (!agent) throw new ServiceError("This agent no longer exists.");
      agent.active = active;
      agent.updatedAt = new Date().toISOString();
      return agent;
    });
  },
};

export const integrationService = {
  async list(): Promise<Integration[]> {
    await latency();
    return db.read((data) => data.integrations);
  },

  /** Simulated sign-in to the app. No real account access is requested. */
  async connect(id: string): Promise<Integration> {
    await latency(1100, 1500);
    return db.write((data) => {
      const integration = data.integrations.find((item) => item.id === id);
      if (!integration) throw new ServiceError("This app isn’t available.");
      integration.connected = true;
      integration.connectedAs = data.session?.email ?? "demo@sedata.ai";
      integration.connectedAt = new Date().toISOString();
      return integration;
    });
  },

  async disconnect(id: string): Promise<Integration> {
    await latency();
    return db.write((data) => {
      const integration = data.integrations.find((item) => item.id === id);
      if (!integration) throw new ServiceError("This app isn’t available.");
      integration.connected = false;
      delete integration.connectedAs;
      delete integration.connectedAt;
      return integration;
    });
  },
};
