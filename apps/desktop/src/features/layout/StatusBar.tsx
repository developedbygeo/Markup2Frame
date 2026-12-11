import { describeDelivery, describePluginConnection } from "@/features/design/delivery-status";
import { countLabel } from "@/features/design/design-summary";
import { useBridgeConnection } from "@/features/design/use-bridge-connection";
import { useDesign } from "@/features/design/use-design";
import { WarningsSheet } from "@/features/design/WarningsSheet";
import { useWorkspace } from "@/features/workspace/use-workspace";

export function StatusBar() {
  const { workspace } = useWorkspace();
  const { summary, published } = useDesign();
  const connection = useBridgeConnection();
  const delivery = describeDelivery(published, connection.status?.lastAck ?? null);

  return (
    <footer className="flex h-7 shrink-0 items-center gap-4 border-t bg-background px-3 text-xs text-muted-foreground">
      <span className="min-w-0 flex-1 truncate">{workspace?.path}</span>
      {summary !== null && (
        <>
          <span>{countLabel(summary.nodeCount, "layer")}</span>
          <WarningsSheet warnings={summary.warnings} />
        </>
      )}
      {delivery !== null && <span>{delivery}</span>}
      <span>{describePluginConnection(connection)}</span>
    </footer>
  );
}
