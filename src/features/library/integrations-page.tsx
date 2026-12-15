import {
  Check,
  CircleCheck,
  CircleSlash,
  KeyRound,
  LoaderCircle,
  PlugZap,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { IntegrationLogo } from "@/components/identity";
import { Card, ErrorState, Page, PageHeader, Skeleton, StatTile } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Integration } from "@/domain/types";
import {
  useConnectIntegration,
  useDisconnectIntegration,
  useIntegrations,
  useWorkflows,
} from "@/hooks/use-data";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function IntegrationsPage() {
  const integrations = useIntegrations();
  const workflows = useWorkflows();
  const disconnect = useDisconnectIntegration();
  const [connecting, setConnecting] = useState<Integration | null>(null);
  const [disconnecting, setDisconnecting] = useState<Integration | null>(null);

  const usage = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const workflow of workflows.data ?? []) {
      for (const node of workflow.nodes) {
        if (!node.integrationId) continue;
        const list = map.get(node.integrationId) ?? [];
        if (!list.includes(workflow.name)) list.push(workflow.name);
        map.set(node.integrationId, list);
      }
    }
    return map;
  }, [workflows.data]);

  const list = integrations.data ?? [];
  const connected = list.filter((item) => item.connected);
  const needed = list.filter((item) => !item.connected && (usage.get(item.id)?.length ?? 0) > 0);

  return (
    <Page>
      <PageHeader
        eyebrow="Library"
        title="Integrations"
        description="Connect the apps your agents work with. You’ll always see what an app can do before you connect it."
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <StatTile
          label="Connected"
          value={integrations.data ? connected.length : "—"}
          icon={CircleCheck}
          tone="teal"
        />
        <StatTile
          label="Not connected"
          value={integrations.data ? list.length - connected.length : "—"}
          icon={CircleSlash}
        />
        <StatTile
          label="Needed by your workflows"
          value={integrations.data && workflows.data ? needed.length : "—"}
          hint={
            needed.length
              ? needed.map((item) => item.name).join(", ")
              : "Everything they use is connected"
          }
          icon={PlugZap}
          tone="coral"
        />
      </div>

      {integrations.isPending ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2" aria-busy="true">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : integrations.isError ? (
        <ErrorState onRetry={() => void integrations.refetch()} />
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {list.map((app) => {
            const usedBy = usage.get(app.id) ?? [];
            return (
              <Card as="li" key={app.id} className="flex flex-col p-5">
                <div className="flex items-start gap-4">
                  <IntegrationLogo brand={app.brand} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-bold">{app.name}</h2>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {app.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {app.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {app.actions.map((action) => (
                    <span
                      key={action}
                      className="rounded-md bg-subtle px-2 py-1 text-[11px] font-medium ring-1 ring-border"
                    >
                      {action}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-1 flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                  <div className="text-xs">
                    <p
                      className={cn(
                        "flex items-center gap-1.5 font-semibold",
                        app.connected
                          ? "text-status-completed"
                          : usedBy.length
                            ? "text-status-failed"
                            : "text-muted-foreground",
                      )}
                    >
                      {app.connected ? (
                        <CircleCheck className="size-3.5" aria-hidden="true" />
                      ) : (
                        <CircleSlash className="size-3.5" aria-hidden="true" />
                      )}
                      {app.connected ? `Connected as ${app.connectedAs ?? "you"}` : "Not connected"}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {app.connected && app.connectedAt
                        ? `Since ${formatDate(app.connectedAt)} · `
                        : ""}
                      {usedBy.length
                        ? `Used by ${usedBy.length} workflow${usedBy.length > 1 ? "s" : ""}`
                        : "Not used by any workflow"}
                    </p>
                  </div>
                  {app.connected ? (
                    <Button variant="outline" size="sm" onClick={() => setDisconnecting(app)}>
                      <Unplug /> Disconnect
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => setConnecting(app)}>
                      <PlugZap /> Connect
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </ul>
      )}

      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4" aria-hidden="true" />
        Demo connections are simulated — no real account is accessed and no data leaves your
        browser.
      </p>

      <ConnectDialog app={connecting} onClose={() => setConnecting(null)} />

      <ConfirmDialog
        open={Boolean(disconnecting)}
        onOpenChange={(open) => !open && setDisconnecting(null)}
        title={`Disconnect ${disconnecting?.name ?? ""}?`}
        description={
          disconnecting && (usage.get(disconnecting.id)?.length ?? 0) > 0 ? (
            <>
              These workflows use {disconnecting.name} and will fail at that step until you
              reconnect:{" "}
              <span className="font-semibold text-foreground">
                {usage.get(disconnecting.id)?.join(", ")}
              </span>
              .
            </>
          ) : (
            "Agents will no longer be able to use this app. You can reconnect at any time."
          )
        }
        confirmLabel="Disconnect"
        destructive
        pending={disconnect.isPending}
        onConfirm={() => {
          if (!disconnecting) return;
          disconnect.mutate(disconnecting.id, {
            onSuccess: () => {
              toast.success(`${disconnecting.name} disconnected`);
              setDisconnecting(null);
            },
            onError: (err) => toast.error(err.message),
          });
        }}
      />
    </Page>
  );
}

function ConnectDialog({ app, onClose }: { app: Integration | null; onClose: () => void }) {
  const connect = useConnectIntegration();
  const [done, setDone] = useState(false);

  const close = () => {
    if (connect.isPending) return;
    setDone(false);
    connect.reset();
    onClose();
  };

  return (
    <Dialog open={Boolean(app)} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md">
        {app ? (
          <>
            <DialogHeader>
              <div className="mb-2 flex items-center gap-3">
                <IntegrationLogo brand={app.brand} size="lg" />
                <span
                  className="h-px flex-1 border-t border-dashed border-border"
                  aria-hidden="true"
                />
                <span className="flex size-10 items-center justify-center rounded-lg bg-foreground font-display text-sm font-extrabold text-background">
                  S
                </span>
              </div>
              <DialogTitle className="font-display">
                {done ? `${app.name} is connected` : `Connect ${app.name} to Sedata.AI`}
              </DialogTitle>
              <DialogDescription>
                {done
                  ? "Your agents can now use the actions below in any workflow."
                  : "Review what your agents will be allowed to do."}
              </DialogDescription>
            </DialogHeader>

            {done ? (
              <div
                className="flex items-center gap-3 rounded-xl bg-status-completed/10 p-4 text-sm text-status-completed"
                role="status"
              >
                <CircleCheck className="size-5 animate-success-pop" aria-hidden="true" />
                <span className="font-semibold">Connection checked and saved.</span>
              </div>
            ) : connect.isPending ? (
              <div className="space-y-3 py-2" role="status" aria-live="polite">
                <div className="flex items-center gap-3 text-sm">
                  <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
                  Waiting for {app.name} to confirm access…
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-1/3 animate-shimmer rounded-full bg-primary" />
                </div>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {app.permissions.map((permission) => (
                  <li key={permission} className="flex items-start gap-2.5 text-sm">
                    <KeyRound
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    {permission}
                  </li>
                ))}
              </ul>
            )}
            {connect.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {connect.error.message}
              </p>
            ) : null}

            <DialogFooter>
              {done ? (
                <Button onClick={close}>
                  <Check /> Done
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={close} disabled={connect.isPending}>
                    Cancel
                  </Button>
                  <Button
                    disabled={connect.isPending}
                    onClick={() =>
                      connect.mutate(app.id, {
                        onSuccess: () => {
                          setDone(true);
                          toast.success(`${app.name} connected`);
                        },
                      })
                    }
                  >
                    {connect.isPending ? <LoaderCircle className="animate-spin" /> : <PlugZap />}
                    Allow and connect
                  </Button>
                </>
              )}
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
