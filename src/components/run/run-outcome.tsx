import { Link } from "@tanstack/react-router";
import { ArrowRight, Ban, CircleX, Copy, FileCheck2, Gauge, Lightbulb } from "lucide-react";
import { toast } from "sonner";

import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import type { RunFailure, RunStatus } from "@/domain/types";
import { cn } from "@/lib/utils";

/** FR-17 final output, or a plain-language explanation of what went wrong (FR-19, NFR-04). */
export function RunOutcome({
  status,
  output,
  failure,
  className,
}: {
  status: RunStatus;
  output?: string | undefined;
  failure?: RunFailure | undefined;
  className?: string;
}) {
  if (status === "completed" && output) {
    return (
      <section
        className={cn(
          "overflow-hidden rounded-xl border border-status-completed/30 bg-card shadow-card",
          className,
        )}
        aria-label="Final result"
      >
        <div className="flex items-center gap-2 border-b border-status-completed/20 bg-status-completed/6 px-4 py-2.5">
          <FileCheck2 className="size-4 text-status-completed" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Final result</h3>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-7 text-xs"
            onClick={() => {
              void navigator.clipboard?.writeText(output).then(
                () => toast.success("Result copied"),
                () => toast.error("Couldn’t copy. Select the text and copy it instead."),
              );
            }}
          >
            <Copy /> Copy
          </Button>
        </div>
        <div className="px-4 py-4">
          <Markdown source={output} />
          <p className="mt-4 border-t border-border pt-3 text-[11px] text-muted-foreground">
            Sample result for this demo. No AI model or app was contacted.
          </p>
        </div>
      </section>
    );
  }

  const icon = status === "turn-limit" ? Gauge : status === "stopped" ? Ban : CircleX;
  const Icon = icon;
  const tone =
    status === "failed"
      ? "border-status-failed/30 bg-status-failed/5"
      : status === "turn-limit"
        ? "border-status-running/30 bg-status-running/5"
        : "border-border bg-subtle";
  const iconTone =
    status === "failed"
      ? "text-status-failed"
      : status === "turn-limit"
        ? "text-status-running"
        : "text-muted-foreground";

  return (
    <section className={cn("rounded-xl border p-4", tone, className)} aria-label="What happened">
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", iconTone)} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{failure?.title ?? "The run didn’t finish"}</h3>
          <p className="mt-1 text-[13px] leading-5 text-foreground/85">
            {failure?.detail ?? "The run ended before it reached an Output step."}
          </p>
          {failure?.fix ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-card px-3 py-2 ring-1 ring-border">
              <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-coral-ink" aria-hidden="true" />
              <p className="text-xs leading-5">
                <span className="font-semibold">What to do next: </span>
                {failure.fix}
              </p>
            </div>
          ) : null}
          {failure?.link ? (
            <Button asChild size="sm" variant="outline" className="mt-3">
              <Link to={failure.link.to}>
                {failure.link.label} <ArrowRight />
              </Link>
            </Button>
          ) : null}
          <p className="mt-3 text-[11px] text-muted-foreground">Your workflow hasn’t changed.</p>
        </div>
      </div>
    </section>
  );
}
