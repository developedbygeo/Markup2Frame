import { LoaderCircleIcon, TagsIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { countLabel } from "@/features/design/design-summary";
import { useDesign } from "@/features/design/use-design";
import { useSettings } from "@/features/settings/use-settings";
import type { LayerNaming, NameSuggestion } from "@/types";
import { progressLabel } from "./layer-naming";
import { useLayerNaming } from "./use-layer-naming";

const HOW_TO_USE = "Ask the local model for readable layer names.";
const NOTHING_CONVERTED = "Send the page to Figma first; its layers are what gets named.";
const PAGE_CHANGED = "The page changed since it was converted. Send it again to name its layers.";

export function NameLayersDialog() {
  const { settings } = useSettings();
  const { tree, matchesThePage } = useDesign();
  const naming = useLayerNaming();
  const [isOpen, setIsOpen] = useState(false);
  if (!settings.layerNaming) {
    return null;
  }

  const canName = tree !== null && matchesThePage;
  const whyUnavailable = tree === null ? NOTHING_CONVERTED : PAGE_CHANGED;
  const showOrHide = (shouldShow: boolean): void => {
    setIsOpen(shouldShow);
    if (shouldShow) {
      void naming.suggest();
    } else {
      naming.stop();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={showOrHide}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={!canName}
          title={canName ? HOW_TO_USE : whyUnavailable}
        >
          <TagsIcon />
          Name layers
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Name layers</DialogTitle>
          <DialogDescription>
            {settings.localModelId === "" ? "The local model" : settings.localModelId} suggests a
            name for each frame from its tag, classes and text. Nothing leaves this computer.
          </DialogDescription>
        </DialogHeader>
        <NamingStep
          naming={naming}
          onClose={() => {
            showOrHide(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

interface NamingStepProps {
  naming: LayerNaming;
  onClose: () => void;
}

function NamingStep({ naming, onClose }: NamingStepProps) {
  const { state } = naming;

  if (state.status === "idle" || state.status === "suggesting") {
    const progress = state.status === "suggesting" ? state.progress : null;
    const arrivedCount = state.status === "suggesting" ? state.suggestions.length : 0;
    return (
      <>
        <p className="flex items-center gap-2 text-sm" role="status">
          <LoaderCircleIcon className="size-4 shrink-0 animate-spin" />
          {progressLabel(progress, arrivedCount)}
        </p>
        <p className="text-xs text-muted-foreground">
          A small model on a laptop can need a minute or more per part. Reasoning models are much
          slower; turn reasoning off for the model in LM Studio if it has that option.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Stop
          </Button>
          {arrivedCount > 0 && (
            <Button onClick={naming.reviewWhatArrived}>
              Stop and review {countLabel(arrivedCount, "name")}
            </Button>
          )}
        </DialogFooter>
      </>
    );
  }

  if (state.status === "failed") {
    return (
      <>
        <p role="alert" className="text-sm text-destructive">
          {state.errorMessage}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => void naming.suggest()}>Try again</Button>
        </DialogFooter>
      </>
    );
  }

  if (state.status === "applied") {
    return (
      <>
        <p className="text-sm" role="status">
          Renamed {countLabel(state.renamedCount, "layer")} and sent the design to Figma again. A
          new Send starts from the page, so it brings back the original names.
        </p>
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </>
    );
  }

  const isApplying = state.status === "applying";
  const acceptedCount = state.suggestions.length - state.rejectedIds.length;
  if (state.suggestions.length === 0) {
    return (
      <>
        <p className="text-sm">The model suggested no new names.</p>
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-md border text-sm">
        {state.suggestions.map((suggestion) => (
          <SuggestionRow
            key={suggestion.id}
            suggestion={suggestion}
            isAccepted={!state.rejectedIds.includes(suggestion.id)}
            isDisabled={isApplying}
            onToggle={() => {
              naming.toggleSuggestion(suggestion.id);
            }}
          />
        ))}
      </ul>
      <DialogFooter>
        <Button variant="outline" disabled={isApplying} onClick={onClose}>
          Keep the current names
        </Button>
        <Button
          disabled={isApplying || acceptedCount === 0}
          onClick={() => void naming.applyAccepted()}
        >
          {isApplying ? "Renaming…" : `Rename ${countLabel(acceptedCount, "layer")}`}
        </Button>
      </DialogFooter>
    </>
  );
}

interface SuggestionRowProps {
  suggestion: NameSuggestion;
  isAccepted: boolean;
  isDisabled: boolean;
  onToggle: () => void;
}

function SuggestionRow({ suggestion, isAccepted, isDisabled, onToggle }: SuggestionRowProps) {
  return (
    <li className="border-b last:border-b-0">
      <label className="flex items-center gap-3 px-3 py-2">
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-primary"
          checked={isAccepted}
          disabled={isDisabled}
          onChange={onToggle}
        />
        <span className="min-w-0 flex-1 truncate text-muted-foreground" title={suggestion.before}>
          {suggestion.before}
        </span>
        <span aria-hidden="true" className="text-muted-foreground">
          →
        </span>
        <span className="min-w-0 flex-1 truncate font-medium" title={suggestion.after}>
          {suggestion.after}
        </span>
      </label>
    </li>
  );
}
