import { LoaderCircleIcon, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDesign } from "./use-design";

export function SendToFigmaButton() {
  const { isSending, sendToFigma } = useDesign();
  const Icon = isSending ? LoaderCircleIcon : SendIcon;

  return (
    <Button size="sm" disabled={isSending} onClick={() => void sendToFigma()}>
      <Icon className={isSending ? "animate-spin" : undefined} />
      {isSending ? "Converting…" : "Send to Figma"}
    </Button>
  );
}
