import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  useReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useEffect, useMemo, useRef, type RefObject } from "react";

import {
  nodeTypes,
  toFlowEdge,
  toFlowNode,
  type StepNodeData,
} from "@/components/workflow/step-flow";
import { useTheme } from "@/hooks/use-theme";
import type { DiffState } from "@/domain/graph";
import type { Agent, Integration, NodeRunStatus, WorkflowEdge, WorkflowNode } from "@/domain/types";
import { cn } from "@/lib/utils";

/**
 * A view-only canvas used by the run monitor, version compare, template previews and the
 * generation screen. Panning and zooming stay available; editing is off.
 */
export function ReadOnlyFlow({
  nodes,
  edges,
  agents,
  integrations,
  nodeStates,
  activeEdgeId,
  doneEdgeIds,
  diff,
  edgeClass,
  animateIn = false,
  controls = true,
  interactive = true,
  className,
  label,
  fitPadding = 0.2,
}: {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  agents: Agent[];
  integrations: Integration[];
  nodeStates?: Record<string, NodeRunStatus> | undefined;
  activeEdgeId?: string | null | undefined;
  doneEdgeIds?: string[] | undefined;
  diff?: Map<string, DiffState> | undefined;
  edgeClass?: ((edge: WorkflowEdge) => string | undefined) | undefined;
  animateIn?: boolean;
  controls?: boolean;
  interactive?: boolean;
  className?: string;
  label: string;
  fitPadding?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const flowNodes = useMemo(
    () =>
      nodes.map((step, index) => {
        const extra: Partial<StepNodeData> = {};
        const status = nodeStates?.[step.id];
        if (status) extra.runStatus = status;
        const diffState = diff?.get(step.id);
        if (diffState) extra.diff = diffState;
        if (animateIn) extra.appearIndex = index;
        return {
          ...toFlowNode(step, { agents, integrations }, extra),
          draggable: false,
          selectable: false,
        };
      }),
    [nodes, agents, integrations, nodeStates, diff, animateIn],
  );

  const flowEdges: Edge[] = useMemo(() => {
    const done = new Set(doneEdgeIds ?? []);
    return edges.map((edge, index) => {
      const active = edge.id === activeEdgeId;
      const custom = edgeClass?.(edge);
      const className =
        custom ??
        (active
          ? "edge-active"
          : done.has(edge.id)
            ? "edge-done"
            : animateIn
              ? "edge-reveal"
              : undefined);
      return toFlowEdge(edge, {
        ...(className ? { className } : {}),
        animated: active,
        ...(animateIn && !active && !done.has(edge.id) ? { delay: index * 110 } : {}),
        ...(active
          ? { color: "var(--color-status-running)" }
          : done.has(edge.id)
            ? { color: "var(--color-status-completed)" }
            : {}),
      });
    });
  }, [edges, activeEdgeId, doneEdgeIds, edgeClass, animateIn]);

  return (
    <div
      ref={containerRef}
      className={cn("sedata-flow canvas-surface relative h-full w-full", className)}
      aria-label={label}
      role="group"
    >
      <ReactFlow
        forceColorMode={resolvedTheme}
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: fitPadding, maxZoom: 1.05 }}
        minZoom={0.3}
        maxZoom={1.6}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={interactive}
        zoomOnScroll={false}
        zoomOnPinch={interactive}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={18}
          size={1.2}
          color="var(--canvas-dot)"
        />
        {controls ? <Controls showInteractive={false} position="bottom-right" /> : null}
        <FitOnResize padding={fitPadding} target={containerRef} />
      </ReactFlow>
    </div>
  );
}

/** Keeps the whole workflow in view when the panel around it changes size. */
export function FitOnResize({
  padding,
  target,
}: {
  padding: number;
  target: RefObject<HTMLDivElement | null>;
}) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const element = target.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    let first = true;
    const observer = new ResizeObserver(() => {
      // The first callback is the initial size, which `fitView` on mount already handles.
      if (first) {
        first = false;
        return;
      }
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => void fitView({ padding, maxZoom: 1.05 }));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [fitView, padding, target]);
  return null;
}
