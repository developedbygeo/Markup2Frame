import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { WorkspacePicker } from "./WorkspacePicker";

export function WelcomeScreen() {
  return (
    <main className="flex min-h-screen items-start justify-center overflow-y-auto bg-muted/40 px-6 py-12">
      <div className="flex w-full max-w-lg flex-col gap-6 rounded-xl border bg-background p-8 shadow-sm">
        <header className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">Markup2Frame</h1>
            <SettingsDialog />
          </div>
          <p className="text-sm text-muted-foreground">
            Turn an HTML page into editable Figma layers. Start by choosing where the page lives.
          </p>
        </header>
        <WorkspacePicker />
      </div>
    </main>
  );
}
