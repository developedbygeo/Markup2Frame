import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { DesignWarning } from "@/types";
import { countLabel } from "./design-summary";

interface WarningsSheetProps {
  warnings: DesignWarning[];
}

export function WarningsSheet({ warnings }: WarningsSheetProps) {
  const label = countLabel(warnings.length, "warning");
  if (warnings.length === 0) {
    return <span>{label}</span>;
  }

  return (
    <Sheet>
      <SheetTrigger className="rounded-sm text-amber-700 underline underline-offset-2 hover:text-amber-900">
        {label}
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Warnings</SheetTitle>
          <SheetDescription>
            Parts of the page that could not be reproduced exactly in Figma.
          </SheetDescription>
        </SheetHeader>
        <ul className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
          {warnings.map((warning, index) => (
            <li key={index} className="flex flex-col gap-1 rounded-md border p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">
                  {warning.code}
                </code>
                {warning.nodeName !== null && (
                  <span className="truncate text-xs text-muted-foreground">{warning.nodeName}</span>
                )}
              </div>
              <p>{warning.message}</p>
              {warning.explanation !== null && (
                <p className="text-xs text-muted-foreground">{warning.explanation}</p>
              )}
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
