import { Bot, Search, Sparkles } from "lucide-react";

import type { AgentColor, Integration } from "@/domain/types";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const agentColorClass: Record<AgentColor, string> = {
  cobalt: "bg-node-agent/12 text-node-agent ring-node-agent/20",
  coral: "bg-coral/12 text-coral-ink ring-coral/25",
  teal: "bg-node-tool/12 text-node-tool ring-node-tool/25",
  violet: "bg-node-output/12 text-node-output ring-node-output/20",
  amber: "bg-node-condition/15 text-[oklch(0.52_0.13_62)] ring-node-condition/30",
  sky: "bg-node-input/12 text-node-input ring-node-input/25",
};

export const agentColors: AgentColor[] = ["cobalt", "coral", "teal", "violet", "amber", "sky"];

export const agentSwatchClass: Record<AgentColor, string> = {
  cobalt: "bg-node-agent",
  coral: "bg-coral",
  teal: "bg-node-tool",
  violet: "bg-node-output",
  amber: "bg-node-condition",
  sky: "bg-node-input",
};

const sizeClass = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-[11px]",
  md: "size-10 text-xs",
  lg: "size-12 text-sm",
} as const;

export function AgentAvatar({
  name,
  color = "cobalt",
  size = "sm",
  className,
}: {
  name: string;
  color?: AgentColor | undefined;
  size?: keyof typeof sizeClass;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-inset",
        agentColorClass[color],
        sizeClass[size],
        className,
      )}
    >
      {initials(name) || <Bot className="size-3.5" />}
    </span>
  );
}

export function HubAvatar({ size = "sm" }: { size?: keyof typeof sizeClass }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-foreground text-background",
        sizeClass[size],
      )}
    >
      <Sparkles className="size-3.5" />
    </span>
  );
}

const brandStyle: Record<Integration["brand"], { bg: string; label: string }> = {
  gmail: { bg: "bg-[oklch(0.53_0.2_27)]", label: "M" },
  sheets: { bg: "bg-[oklch(0.5_0.13_150)]", label: "S" },
  shopify: { bg: "bg-[oklch(0.5_0.12_135)]", label: "S" },
  slack: { bg: "bg-[oklch(0.42_0.15_330)]", label: "#" },
  docs: { bg: "bg-[oklch(0.55_0.17_258)]", label: "D" },
  notion: { bg: "bg-[oklch(0.22_0.01_260)]", label: "N" },
  calendar: { bg: "bg-[oklch(0.5_0.14_245)]", label: "31" },
  search: { bg: "bg-[oklch(0.5_0.05_258)]", label: "" },
};

export function IntegrationLogo({
  brand,
  size = "md",
  className,
}: {
  brand: Integration["brand"];
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const style = brandStyle[brand];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg font-display font-extrabold text-white shadow-sm",
        style.bg,
        size === "sm" && "size-6 rounded-md text-[10px]",
        size === "md" && "size-10 text-sm",
        size === "lg" && "size-12 text-base",
        className,
      )}
    >
      {brand === "search" ? <Search className="size-[45%]" /> : style.label}
    </span>
  );
}
