import { AppLayout } from "@/features/layout/AppLayout";
import { useWorkspace } from "@/features/workspace/use-workspace";
import { WelcomeScreen } from "@/features/workspace/WelcomeScreen";
import { WorkspaceProvider } from "@/features/workspace/WorkspaceProvider";

export function App() {
  return (
    <WorkspaceProvider>
      <Workbench />
    </WorkspaceProvider>
  );
}

function Workbench() {
  const { workspace } = useWorkspace();
  return workspace === null ? <WelcomeScreen /> : <AppLayout />;
}
