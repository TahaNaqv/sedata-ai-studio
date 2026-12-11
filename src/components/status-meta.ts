import {
  CircleCheck,
  CircleDashed,
  CircleSlash,
  CircleX,
  Clock3,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";

import type { NodeRunStatus } from "@/domain/types";

export type Tone = "neutral" | "running" | "success" | "danger" | "warning" | "info";

/** How each step status is shown: always icon + text + colour (NFR-07). */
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
