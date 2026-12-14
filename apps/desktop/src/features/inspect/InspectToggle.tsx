import { ScanSearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDesign } from "@/features/design/use-design";
import { useInspect } from "./use-inspect";

const HOW_TO_USE = "Hover the preview to see the layer each part of the page became.";
const NOTHING_CONVERTED = "Send the page to Figma first; Inspect shows the layers it became.";
const PAGE_CHANGED = "The page changed since it was converted. Send it again to inspect it.";

export function InspectToggle() {
  const { tree } = useDesign();
  const { canInspect, isInspecting, toggleInspecting } = useInspect();
  const whyUnavailable = tree === null ? NOTHING_CONVERTED : PAGE_CHANGED;

  return (
    <Button
      variant={isInspecting ? "secondary" : "ghost"}
      size="sm"
      aria-pressed={isInspecting}
      disabled={!canInspect}
      title={canInspect ? HOW_TO_USE : whyUnavailable}
      onClick={toggleInspecting}
    >
      <ScanSearchIcon />
      Inspect
    </Button>
  );
}
