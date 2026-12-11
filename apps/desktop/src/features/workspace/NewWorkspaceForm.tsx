import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { NewWorkspaceValues } from "./new-workspace-form";
import { newWorkspaceSchema, pastedHtmlOrStarter } from "./new-workspace-form";
import { useWorkspace } from "./use-workspace";

export function NewWorkspaceForm() {
  const { createWorkspace, isBusy } = useWorkspace();
  const form = useForm<NewWorkspaceValues>({
    resolver: zodResolver(newWorkspaceSchema),
    defaultValues: { name: "", html: "" },
  });
  const nameError = form.formState.errors.name?.message;

  const submit = form.handleSubmit(({ name, html }) =>
    createWorkspace(name, pastedHtmlOrStarter(html)),
  );

  return (
    <form className="flex flex-col gap-3" onSubmit={(event) => void submit(event)}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="workspace-name">Name</Label>
        <Input
          id="workspace-name"
          placeholder="Landing page"
          aria-invalid={nameError !== undefined}
          aria-describedby={nameError === undefined ? undefined : "workspace-name-error"}
          {...form.register("name")}
        />
        {nameError !== undefined && (
          <p id="workspace-name-error" className="text-sm text-destructive">
            {nameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="workspace-html">HTML (optional)</Label>
        <Textarea
          id="workspace-html"
          className="h-28 resize-none font-mono text-xs"
          placeholder="Paste a page here, or leave empty to start from a blank one."
          {...form.register("html")}
        />
      </div>

      <Button type="submit" disabled={isBusy} className="self-start">
        Create workspace
      </Button>
    </form>
  );
}
