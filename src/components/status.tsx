import {
  Ban,
  CircleCheck,
  CircleDashed,
  CircleSlash,
  CircleX,
  Clock3,
  FilePen,
  Gauge,
  LoaderCircle,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import type { LiveRunStatus, NodeRunStatus, WorkflowStatus } from "@/domain/types";
import { cn } from "@/lib/utils";

/**
 * Status is always shown as icon + text + colour (NFR-07), never colour alone.
 * Class names are written in full so Tailwind can generate them.
 */

type Tone = "neutral" | "running" | "success" | "danger" | "warning" | "info";

const toneClass: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground ring-border",
  running: "bg-status-running/10 text-status-running ring-status-running/25",
  success: "bg-status-completed/10 text-status-completed ring-status-completed/25",
  danger: "bg-status-failed/10 text-status-failed ring-status-failed/25",
  warning: "bg-status-running/10 text-status-running ring-status-running/25",
  info: "bg-primary/8 text-primary ring-primary/20",
};

export function Pill({
  tone,
  icon: Icon,
  children,
  spin = false,
  className,
}: {
  tone: Tone;
  icon: LucideIcon;
  children: React.ReactNode;
  spin?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        toneClass[tone],
        className,
      )}
    >
      <Icon className={cn("size-3.5 shrink-0", spin && "animate-spin")} aria-hidden="true" />
      {children}
    </span>
  );
}

const workflowStatus: Record<WorkflowStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  ready: { label: "Ready", tone: "success", icon: CircleCheck },
  draft: { label: "Draft", tone: "neutral", icon: FilePen },
  "needs-attention": { label: "Needs attention", tone: "warning", icon: TriangleAlert },
};

export function WorkflowStatusBadge({ status }: { status: WorkflowStatus }) {
  const item = workflowStatus[status];
  return (
    <Pill tone={item.tone} icon={item.icon}>
      {item.label}
    </Pill>
  );
}

const runStatus: Record<LiveRunStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  idle: { label: "Waiting", tone: "neutral", icon: Clock3 },
  running: { label: "Running", tone: "running", icon: LoaderCircle },
  completed: { label: "Completed", tone: "success", icon: CircleCheck },
  failed: { label: "Failed", tone: "danger", icon: CircleX },
  stopped: { label: "Stopped", tone: "neutral", icon: Ban },
  "turn-limit": { label: "Turn limit reached", tone: "warning", icon: Gauge },
};

export function RunStatusBadge({
  status,
  className,
}: {
  status: LiveRunStatus;
  className?: string;
}) {
  const item = runStatus[status];
  return (
    <Pill
      tone={item.tone}
      icon={item.icon}
      spin={status === "running"}
      {...(className ? { className } : {})}
    >
      {item.label}
    </Pill>
  );
}

export const nodeStatusMeta: Record<
  NodeRunStatus,
  { label: string; tone: Tone; icon: LucideIcon }
> = {
  waiting: { label: "Waiting", tone: "neutral", icon: Clock3 },
  running: { label: "Running", tone: "running", icon: LoaderCircle },
  completed: { label: "Completed", tone: "success", icon: CircleCheck },
  failed: { label: "Failed", tone: "danger", icon: CircleX },
  skipped: { label: "Not needed", tone: "neutral", icon: CircleDashed },
  stopped: { label: "Stopped", tone: "neutral", icon: CircleSlash },
};

export function NodeStatusBadge({ status }: { status: NodeRunStatus }) {
  const item = nodeStatusMeta[status];
  return (
    <Pill
      tone={item.tone}
      icon={item.icon}
      spin={status === "running"}
      className="px-2 py-0.5 text-[11px]"
    >
      {item.label}
    </Pill>
  );
}

export function TestResultBadge({ passed }: { passed: boolean }) {
  return passed ? (
    <Pill tone="success" icon={CircleCheck}>
      Passed
    </Pill>
  ) : (
    <Pill tone="danger" icon={CircleX}>
      Failed
    </Pill>
  );
}
