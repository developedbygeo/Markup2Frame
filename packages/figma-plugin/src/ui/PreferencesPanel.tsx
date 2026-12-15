import type { BuildPreferences } from "../types/index.ts";

interface PreferencesPanelProps {
  preferences: BuildPreferences;
  isBusy: boolean;
  onEdit: (preferences: BuildPreferences) => void;
}

export function PreferencesPanel({ preferences, isBusy, onEdit }: PreferencesPanelProps) {
  return (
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
  );
}
