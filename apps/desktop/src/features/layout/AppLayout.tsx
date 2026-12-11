import { LivePreview } from "@/features/preview/LivePreview";
import { DEFAULT_VIEWPORT_WIDTH } from "@/features/preview/preview-frame";
import { StatusBar } from "./StatusBar";
import { Toolbar } from "./Toolbar";

export function AppLayout() {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <Toolbar viewportWidth={DEFAULT_VIEWPORT_WIDTH} />
      <main className="min-h-0 flex-1">
        <LivePreview viewportWidth={DEFAULT_VIEWPORT_WIDTH} />
      </main>
      <StatusBar />
    </div>
  );
}
