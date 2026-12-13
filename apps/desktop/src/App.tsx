import { SettingsProvider } from "@/features/settings/SettingsProvider";
import { AppLayout } from "@/features/layout/AppLayout";
import { useWorkspace } from "@/features/workspace/use-workspace";
import { WelcomeScreen } from "@/features/workspace/WelcomeScreen";
import { WorkspaceProvider } from "@/features/workspace/WorkspaceProvider";

export function App() {
  return (
    <SettingsProvider>
      <WorkspaceProvider>
        <Workbench />
      </WorkspaceProvider>
    </SettingsProvider>
  );
}

function Workbench() {
  const { workspace } = useWorkspace();
  return workspace === null ? <WelcomeScreen /> : <AppLayout />;
}
