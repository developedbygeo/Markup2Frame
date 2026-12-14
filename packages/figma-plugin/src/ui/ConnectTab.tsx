import type { Connection } from "../types/index.ts";
import { BRIDGE_PORTS } from "./bridge-client.ts";
import { canConnect, tokenLengthHint } from "./ui-state.ts";

interface ConnectTabProps {
  connection: Connection;
  notice: string | null;
  isBusy: boolean;
  onEdit: (connection: Connection) => void;
  onPull: () => void;
}

export function ConnectTab({ connection, notice, isBusy, onEdit, onPull }: ConnectTabProps) {
  const tokenHint = tokenLengthHint(connection.token);

  return (
    <div className="stack">
      <label className="field">
        <span>Port</span>
        <select
          value={connection.port}
          onChange={(event) => {
            onEdit({ ...connection, port: Number(event.target.value) });
          }}
        >
          {BRIDGE_PORTS.map((port) => (
            <option key={port} value={port}>
              {port}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Token</span>
        <input
          type="password"
          value={connection.token}
          placeholder="Paste the token from the app's settings"
          onChange={(event) => {
            onEdit({ ...connection, token: event.target.value.trim() });
          }}
        />
        {tokenHint !== null && <span className="hint">{tokenHint}</span>}
      </label>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={connection.autoPull}
          onChange={(event) => {
            onEdit({ ...connection, autoPull: event.target.checked });
          }}
        />
        <span>Build automatically when the app sends a new design</span>
      </label>

      <button
        type="button"
        className="primary"
        disabled={isBusy || !canConnect(connection)}
        onClick={onPull}
      >
        Pull latest
      </button>

      {notice !== null && (
        <p role="alert" className="notice">
          {notice}
        </p>
      )}
    </div>
  );
}
