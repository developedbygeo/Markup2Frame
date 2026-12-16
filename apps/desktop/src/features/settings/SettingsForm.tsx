import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { chooseFolder } from "@/api/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeModel } from "@/features/local-models/local-agents";
import { useLocalModels } from "@/features/local-models/use-local-models";
import type { Settings } from "@/types";
import { settingsSchema } from "./settings";
import { useSettings } from "./use-settings";

const NO_DEFAULT_MODEL = "";

interface SettingsFormProps {
  onSaved: () => void;
}

export function SettingsForm({ onSaved }: SettingsFormProps) {
  const { settings, saveSettings } = useSettings();
  const localModels = useLocalModels(settings.localEndpoint);
  const form = useForm<Settings>({
    resolver: zodResolver(settingsSchema),
    defaultValues: settings,
  });
  const { errors } = form.formState;
  const availableModels = localModels.state.status === "ready" ? localModels.state.models : [];

  const browseForFolder = async (): Promise<void> => {
    const folder = await chooseFolder();
    if (folder !== null) {
      form.setValue("workspacesFolder", folder, { shouldDirty: true });
    }
  };

  const submit = form.handleSubmit((values) => {
    saveSettings({ ...values, viewportWidths: settings.viewportWidths });
    onSaved();
  });

  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => void submit(event)}>
      <Field
        id="workspaces-folder"
        label="Folder for new workspaces"
        hint="Leave empty to use the Markup2Frame folder in your home folder."
        error={errors.workspacesFolder?.message}
      >
        <div className="flex gap-2">
          <Input
            id="workspaces-folder"
            placeholder="Default"
            {...form.register("workspacesFolder")}
          />
          <Button type="button" variant="outline" onClick={() => void browseForFolder()}>
            Browse…
          </Button>
        </div>
      </Field>

      <Field
        id="local-endpoint"
        label="LM Studio address"
        hint="Used by the terminal tabs that run an agent on a local model."
        error={errors.localEndpoint?.message}
      >
        <Input
          id="local-endpoint"
          aria-invalid={errors.localEndpoint !== undefined}
          {...form.register("localEndpoint")}
        />
      </Field>

      <Field
        id="local-model"
        label="Default local model"
        hint={
          localModels.state.status === "failed"
            ? "LM Studio is not answering at the saved address, so its models cannot be listed now."
            : "Preselected for a workspace that has not used a local model yet, and used to name layers."
        }
        error={errors.localModelId?.message}
      >
        <select
          id="local-model"
          className="h-9 rounded-md border bg-background px-2 text-sm"
          {...form.register("localModelId")}
        >
          <option value={NO_DEFAULT_MODEL}>No default</option>
          {settings.localModelId !== NO_DEFAULT_MODEL &&
            !availableModels.some((model) => model.id === settings.localModelId) && (
              <option value={settings.localModelId}>{settings.localModelId}</option>
            )}
          {availableModels.map((model) => (
            <option key={model.id} value={model.id}>
              {describeModel(model)}
            </option>
          ))}
        </select>
      </Field>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <input
            id="smart-layout"
            type="checkbox"
            className="size-4 accent-primary"
            {...form.register("smartLayout")}
          />
          <Label htmlFor="smart-layout">Smart layout</Label>
        </div>
        <p className="text-xs text-muted-foreground">
          Turns evenly spaced stacks of blocks into vertical auto layout. Without it, only flex and
          grid containers get auto layout.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <input
            id="layer-naming"
            type="checkbox"
            className="size-4 accent-primary"
            {...form.register("layerNaming")}
          />
          <Label htmlFor="layer-naming">Name layers with the local model</Label>
        </div>
        <p className="text-xs text-muted-foreground">
          Adds a Name layers button that asks the default local model for readable frame names. You
          review the names before they are used.
        </p>
      </div>

      <Button type="submit" className="self-start">
        Save settings
      </Button>
    </form>
  );
}

interface FieldProps {
  id: string;
  label: string;
  hint: string;
  error: string | undefined;
  children: React.ReactNode;
}

function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error === undefined ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
