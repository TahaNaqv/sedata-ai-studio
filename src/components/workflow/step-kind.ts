import { Bot, FileCheck2, GitBranch, Inbox, Wrench, type LucideIcon } from "lucide-react";

import type { NodeKind } from "@/domain/types";

/** Icon and colour classes for each step type. */
export const kindMeta: Record<
  NodeKind,
  { icon: LucideIcon; tile: string; label: string; stripe: string; swatch: string }
> = {
  input: {
    icon: Inbox,
    tile: "bg-node-input/12 text-node-input",
    label: "text-node-input",
    stripe: "bg-node-input",
    swatch: "bg-node-input",
  },
  agent: {
    icon: Bot,
    tile: "bg-node-agent/10 text-node-agent",
    label: "text-node-agent",
    stripe: "bg-node-agent",
    swatch: "bg-node-agent",
  },
  tool: {
    icon: Wrench,
    tile: "bg-node-tool/12 text-node-tool",
    label: "text-node-tool",
    stripe: "bg-node-tool",
    swatch: "bg-node-tool",
  },
  condition: {
    icon: GitBranch,
    tile: "bg-node-condition/15 text-[oklch(0.52_0.13_62)]",
    label: "text-[oklch(0.52_0.13_62)]",
    stripe: "bg-node-condition",
    swatch: "bg-node-condition",
  },
  output: {
    icon: FileCheck2,
    tile: "bg-node-output/10 text-node-output",
    label: "text-node-output",
    stripe: "bg-node-output",
    swatch: "bg-node-output",
  },
};
