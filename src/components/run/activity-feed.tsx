import { ArrowRight, CircleX, GitBranch, Info, PlugZap, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";

import { AgentAvatar, HubAvatar } from "@/components/identity";
import type { Agent, Integration, RunEvent } from "@/domain/types";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function Meta({ event }: { event: RunEvent }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <time dateTime={event.at}>{formatTime(event.at)}</time>
      {event.turn > 0 ? (
        <>
          <span aria-hidden="true">·</span>
          <span>Turn {event.turn}</span>
        </>
      ) : null}
    </span>
  );
}

function EventItem({ event, integrations }: { event: RunEvent; integrations: Integration[] }) {
  switch (event.kind) {
    case "input":
      return (
        <li className="flex justify-end animate-fade-up">
          <div className="max-w-[88%]">
            <div className="mb-1 flex items-center justify-end gap-2">
              <Meta event={event} />
              <span className="text-xs font-semibold">You</span>
            </div>
            <p className="whitespace-pre-wrap rounded-2xl rounded-tr-md bg-primary px-3.5 py-2.5 text-[13px] leading-5 text-primary-foreground">
              {event.text}
            </p>
          </div>
        </li>
      );
    case "message":
      return (
        <li className="flex gap-2.5 animate-fade-up">
          <AgentAvatar name={event.from.name} color={event.from.color} size="sm" className="mt-5" />
          <div className="min-w-0 max-w-[88%]">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold">{event.from.name}</span>
              <Meta event={event} />
            </div>
            <p className="rounded-2xl rounded-tl-md border border-border bg-card px-3.5 py-2.5 text-[13px] leading-5 shadow-card">
              {event.text}
            </p>
          </div>
        </li>
      );
    case "handoff":
      return (
        <li
          className="flex items-center gap-2 animate-fade-up"
          aria-label={`Message hub: ${event.from.name} to ${event.to?.name ?? ""}, turn ${event.turn}`}
        >
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
          <span className="flex max-w-[92%] flex-wrap items-center justify-center gap-1.5 rounded-full border border-border bg-subtle px-3 py-1 text-[11px] text-muted-foreground">
            <Sparkles className="size-3 text-coral-ink" aria-hidden="true" />
            <span className="font-semibold text-foreground">Message hub</span>
            <span>{event.from.name}</span>
            <ArrowRight className="size-3" aria-hidden="true" />
            <span className="font-medium text-foreground">{event.to?.name}</span>
            <span aria-hidden="true">·</span>
            <span>Turn {event.turn}</span>
          </span>
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </li>
      );
    case "tool-call":
    case "tool-result": {
      const integration = integrations.find(
        (item) => item.name === (event.kind === "tool-call" ? event.to?.name : event.from.name),
      );
      return (
        <li className="ml-10 animate-fade-up">
          <div className="flex items-start gap-2.5 rounded-xl border border-node-tool/25 bg-node-tool/5 px-3 py-2">
            <PlugZap className="mt-0.5 size-3.5 shrink-0 text-node-tool" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-node-tool">
                {event.kind === "tool-call"
                  ? `Tool call · ${integration?.name ?? event.to?.name ?? "App"}`
                  : `Tool result · ${integration?.name ?? event.from.name}`}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-5 text-foreground">{event.text}</p>
            </div>
            <Meta event={event} />
          </div>
        </li>
      );
    }
    case "decision":
      return (
        <li className="flex gap-2.5 animate-fade-up">
          <HubAvatar size="sm" />
          <div className="min-w-0 flex-1 rounded-xl border border-node-condition/35 bg-node-condition/8 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-node-condition-ink">
                <GitBranch className="size-3" aria-hidden="true" /> Decision
              </span>
              <Meta event={event} />
            </div>
            <p className="mt-0.5 text-[12.5px] leading-5">{event.text}</p>
          </div>
        </li>
      );
    case "error":
      return (
        <li className="animate-fade-up">
          <div
            role="alert"
            className="flex gap-2.5 rounded-xl border border-status-failed/30 bg-status-failed/6 px-3 py-2.5"
          >
            <CircleX className="mt-0.5 size-4 shrink-0 text-status-failed" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-status-failed">
                  {event.from.name} failed
                </span>
                <Meta event={event} />
              </div>
              <p className="mt-0.5 text-[12.5px] leading-5 text-foreground">{event.text}</p>
            </div>
          </div>
        </li>
      );
    case "output":
      return (
        <li className="flex items-center justify-center gap-2 py-1 text-xs font-semibold text-status-completed animate-fade-up">
          <Sparkles className="size-3.5" aria-hidden="true" /> {event.text}
        </li>
      );
    default:
      return (
        <li className="flex items-start gap-2 px-1 text-[11.5px] leading-5 text-muted-foreground animate-fade-up">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {event.text} <Meta event={event} />
          </span>
        </li>
      );
  }
}

/** FR-16: messages between agents, in time order, with timestamps. */
export function ActivityFeed({
  events,
  integrations,
  autoScroll = false,
  thinkingAgent,
  className,
}: {
  events: RunEvent[];
  integrations: Integration[];
  autoScroll?: boolean;
  thinkingAgent?: Agent | undefined;
  className?: string;
}) {
  const endRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (autoScroll) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [events.length, autoScroll]);

  return (
    <ol className={cn("space-y-3.5", className)} aria-live={autoScroll ? "polite" : undefined}>
      {events.map((event) => (
        <EventItem key={event.id} event={event} integrations={integrations} />
      ))}
      {thinkingAgent ? (
        <li className="animate-fade-up">
          <div
            role="status"
            aria-label={`${thinkingAgent.name} is thinking`}
            className="flex items-center gap-2.5"
          >
            <AgentAvatar name={thinkingAgent.name} color={thinkingAgent.color} size="sm" />
            <span
              className="typing-dots flex items-center gap-1 rounded-2xl rounded-tl-md border border-border bg-card px-3.5 py-3 shadow-card"
              aria-hidden="true"
            >
              <span className="size-1.5 rounded-full bg-primary" />
              <span className="size-1.5 rounded-full bg-primary" />
              <span className="size-1.5 rounded-full bg-primary" />
            </span>
            <span className="sr-only">{thinkingAgent.name} is preparing a response…</span>
          </div>
        </li>
      ) : null}
      <li ref={endRef} aria-hidden="true" />
    </ol>
  );
}
