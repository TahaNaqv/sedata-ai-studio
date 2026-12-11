import type { AgentColor } from "@/domain/types";

/** Colours an agent can be given, and the solid swatch shown in the colour picker. */
export const agentColors: AgentColor[] = ["cobalt", "coral", "teal", "violet", "amber", "sky"];

export const agentSwatchClass: Record<AgentColor, string> = {
  cobalt: "bg-node-agent",
  coral: "bg-coral",
  teal: "bg-node-tool",
  violet: "bg-node-output",
  amber: "bg-node-condition",
  sky: "bg-node-input",
};
