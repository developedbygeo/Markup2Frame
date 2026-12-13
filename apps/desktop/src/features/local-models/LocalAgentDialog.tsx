import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useSettings } from "@/features/settings/use-settings";
import { useWorkspace } from "@/features/workspace/use-workspace";
import type { LocalAgent, LocalAgentLaunch, LocalModel } from "@/types";
import {
  buildLocalAgentLaunch,
  contextWarning,
  describeModel,
  pickInitialModelId,
} from "./local-agents";
import { loadRememberedModelId, rememberModelId } from "./remembered-model";
import { useLocalModels } from "./use-local-models";

interface LocalAgentDialogProps {
  agent: LocalAgent;
  onStart: (launch: LocalAgentLaunch) => void;
  onCancel: () => void;
}

export function LocalAgentDialog({ agent, onStart, onCancel }: LocalAgentDialogProps) {
  const { localEndpoint } = useSettings().settings;
  const { state, retry } = useLocalModels(localEndpoint);

  return (
    <Dialog
      open
      onOpenChange={(shouldStayOpen) => {
        if (!shouldStayOpen) {
          onCancel();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{agent.label}</DialogTitle>
          <DialogDescription>
            Runs the agent in a new terminal tab against a model in LM Studio on this computer.
          </DialogDescription>
        </DialogHeader>

        {state.status === "loading" && (
          <p className="text-sm text-muted-foreground">Looking for LM Studio…</p>
        )}
        {state.status === "failed" && (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-destructive">
              {state.errorMessage}
            </p>
            <Button variant="outline" size="sm" onClick={retry}>
              Try again
            </Button>
          </div>
        )}
        {state.status === "ready" && (
          <ModelChoice agent={agent} models={state.models} onStart={onStart} />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface ModelChoiceProps {
  agent: LocalAgent;
  models: LocalModel[];
  onStart: (launch: LocalAgentLaunch) => void;
}

function ModelChoice({ agent, models, onStart }: ModelChoiceProps) {
  const { workspace } = useWorkspace();
  const { localEndpoint, localModelId } = useSettings().settings;
  const workspacePath = workspace?.path ?? "";
  const [modelId, setModelId] = useState(() =>
    pickInitialModelId(models, loadRememberedModelId(localStorage, workspacePath) ?? localModelId),
  );
  const chosenModel = models.find((model) => model.id === modelId);
  const launch =
    chosenModel === undefined ? null : buildLocalAgentLaunch(agent, chosenModel.id, localEndpoint);
  const warning = chosenModel === undefined ? null : contextWarning(chosenModel);

  if (models.length === 0) {
    return (
      <p role="alert" className="text-sm text-destructive">
        LM Studio has no chat models. Download one in LM Studio, then open this again.
      </p>
    );
  }

  const start = (): void => {
    if (launch !== null && chosenModel !== undefined) {
      rememberModelId(localStorage, workspacePath, chosenModel.id);
      onStart(launch);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="local-model">Model</Label>
        <select
          id="local-model"
          className="h-9 rounded-md border bg-background px-2 text-sm"
          value={modelId ?? ""}
          onChange={(event) => {
            setModelId(event.target.value);
          }}
        >
          {models.map((model) => (
            <option key={model.id} value={model.id}>
              {describeModel(model)}
            </option>
          ))}
        </select>
      </div>

      {warning !== null && <p className="text-sm text-amber-700">{warning}</p>}
      {chosenModel !== undefined && launch === null && (
        <p role="alert" className="text-sm text-destructive">
          This model&apos;s name contains characters that cannot be used in a command.
        </p>
      )}

      <DialogFooter>
        <Button disabled={launch === null} onClick={start}>
          Start
        </Button>
      </DialogFooter>
    </div>
  );
}
