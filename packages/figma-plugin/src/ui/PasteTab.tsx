import { useState } from "react";

interface PasteTabProps {
  isBusy: boolean;
  onBuild: (pastedJson: string) => void;
}

export function PasteTab({ isBusy, onBuild }: PasteTabProps) {
  const [pastedJson, setPastedJson] = useState("");

  return (
    <div className="stack">
      <label className="field">
        <span>Design Tree JSON</span>
        <textarea
          rows={10}
          value={pastedJson}
          placeholder="Paste a Design Tree here"
          onChange={(event) => {
            setPastedJson(event.target.value);
          }}
        />
      </label>
      <button
        type="button"
        className="primary"
        disabled={isBusy || pastedJson.trim() === ""}
        onClick={() => {
          onBuild(pastedJson);
        }}
      >
        Build
      </button>
    </div>
  );
}
