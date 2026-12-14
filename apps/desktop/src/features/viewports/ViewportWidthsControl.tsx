import { PlusIcon, XIcon } from "lucide-react";
import type { SyntheticEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSettings } from "@/features/settings/use-settings";
import {
  addViewportWidth,
  canAddViewportWidth,
  canRemoveViewportWidth,
  removeViewportWidth,
} from "./viewport-widths";

export function ViewportWidthsControl() {
  const { settings, saveSettings } = useSettings();
  const widths = settings.viewportWidths;
  const [typedWidth, setTypedWidth] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const saveWidths = (viewportWidths: number[]): void => {
    saveSettings({ ...settings, viewportWidths });
  };

  const addTypedWidth = (event: SyntheticEvent): void => {
    event.preventDefault();
    const addition = addViewportWidth(widths, typedWidth);
    if (!addition.ok) {
      setErrorMessage(addition.message);
      return;
    }
    saveWidths(addition.widths);
    setTypedWidth("");
    setErrorMessage(null);
  };

  return (
    <div className="flex items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Viewports</span>
      <ul className="flex items-center gap-1">
        {widths.map((width) => (
          <li key={width} className="flex h-6 items-center rounded-md border pl-2 tabular-nums">
            {width}
            <button
              type="button"
              className="flex size-6 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
              aria-label={`Remove the ${width} px viewport`}
              disabled={!canRemoveViewportWidth(widths)}
              onClick={() => {
                saveWidths(removeViewportWidth(widths, width));
              }}
            >
              <XIcon className="size-3" />
            </button>
          </li>
        ))}
      </ul>

      {canAddViewportWidth(widths) && (
        <form className="flex items-center gap-1" noValidate onSubmit={addTypedWidth}>
          <Input
            type="number"
            inputMode="numeric"
            placeholder="Width"
            aria-label="Viewport width to add, in pixels"
            aria-invalid={errorMessage !== null}
            className="h-6 w-18 px-2 text-xs md:text-xs"
            value={typedWidth}
            onChange={(event) => {
              setTypedWidth(event.target.value);
              setErrorMessage(null);
            }}
          />
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            className="size-6"
            aria-label="Add the viewport"
          >
            <PlusIcon className="size-3.5" />
          </Button>
        </form>
      )}
      {errorMessage !== null && (
        <span role="alert" className="text-destructive">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
