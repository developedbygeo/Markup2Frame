import { useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { copyText } from "@/api/clipboard";
import { installFigmaPlugin } from "@/api/figma-plugin";
import { Button } from "@/components/ui/button";
import type { InstalledPlugin } from "@/types";

export function PluginFolderPanel() {
  const [installed, setInstalled] = useState<InstalledPlugin | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openPluginFolder = async (): Promise<void> => {
    try {
      const plugin = await installFigmaPlugin();
      setInstalled(plugin);
      setNotice(
        plugin.isFolderShown
          ? null
          : "The folder could not be opened. Find it with the path above.",
      );
    } catch (thrown) {
      setNotice(errorMessageOf(thrown));
    }
  };

  const copyManifestPath = async (manifestPath: string): Promise<void> => {
    try {
      await copyText(manifestPath);
      setNotice("Path copied. Paste it into the file window Figma opens.");
    } catch {
      setNotice("The path could not be copied. Select it and copy it by hand.");
    }
  };

  return (
    <section aria-labelledby="plugin-folder-heading" className="flex flex-col gap-3">
      <h3 id="plugin-folder-heading" className="text-sm font-semibold">
        Figma plugin files
      </h3>
      <p className="text-sm text-muted-foreground">
        The plugin comes with this app. This button puts a copy that matches this version of the app
        in your Markup2Frame folder and opens it. In the Figma desktop app, choose Plugins →
        Development → Import plugin from manifest… and pick manifest.json from that folder. Press
        the button again after updating the app.
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => void openPluginFolder()}
      >
        Open plugin folder
      </Button>

      {installed !== null && (
        <div className="flex items-center justify-between gap-2">
          <p aria-label="Path of manifest.json" className="font-mono text-xs break-all">
            {installed.manifestPath}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyManifestPath(installed.manifestPath)}
          >
            Copy path
          </Button>
        </div>
      )}
      {notice !== null && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
    </section>
  );
}
