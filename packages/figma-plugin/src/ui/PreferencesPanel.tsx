import type { BuildPreferences, RootPlacement } from "../types/index.ts";

const PLACEMENT_LABELS: Record<RootPlacement, string> = {
  VIEWPORT_CENTER: "In the middle of the view",
  BESIDE_SELECTION: "To the right of the selection",
};

interface PreferencesPanelProps {
  preferences: BuildPreferences;
  isBusy: boolean;
  onEdit: (preferences: BuildPreferences) => void;
}

export function PreferencesPanel({ preferences, isBusy, onEdit }: PreferencesPanelProps) {
  return (
    <>
      <fieldset className="preferences" disabled={isBusy}>
        <legend>Placement</legend>
        <label className="field">
          <span>Put a new design</span>
          <select
            value={preferences.rootPlacement}
            onChange={(event) => {
              const rootPlacement =
                event.target.value === "BESIDE_SELECTION" ? "BESIDE_SELECTION" : "VIEWPORT_CENTER";
              onEdit({ ...preferences, rootPlacement });
            }}
          >
            {Object.entries(PLACEMENT_LABELS).map(([placement, label]) => (
              <option key={placement} value={placement}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={preferences.replacesPreviousImport}
            onChange={(event) => {
              onEdit({ ...preferences, replacesPreviousImport: event.target.checked });
            }}
          />
          <span>Replace the previous import of the same page, in the same place</span>
        </label>
      </fieldset>
      <fieldset className="preferences" disabled={isBusy}>
        <legend>Experimental</legend>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={preferences.createsComponents}
            onChange={(event) => {
              onEdit({ ...preferences, createsComponents: event.target.checked });
            }}
          />
          <span>Turn parts that repeat three times or more into a component</span>
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={preferences.createsVariables}
            onChange={(event) => {
              onEdit({ ...preferences, createsVariables: event.target.checked });
            }}
          />
          <span>Create variables from the page's CSS custom properties</span>
        </label>
      </fieldset>
    </>
  );
}
