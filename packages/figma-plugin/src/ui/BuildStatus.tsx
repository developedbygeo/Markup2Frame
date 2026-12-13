import type { BuildPhase, BuildWarning } from "../types/index.ts";

interface BuildStatusProps {
  phase: BuildPhase;
}

export function BuildStatus({ phase }: BuildStatusProps) {
  switch (phase.name) {
    case "idle":
      return null;
    case "preparing":
      return <p className="status">Getting the design…</p>;
    case "building": {
      const built = phase.progress?.builtNodes ?? 0;
      const total = phase.progress?.totalNodes ?? 0;
      return (
        <div className="status">
          <p>{total === 0 ? "Building…" : `Building ${built} of ${total} layers…`}</p>
          <progress value={built} max={Math.max(total, 1)} />
        </div>
      );
    }
    case "built":
      return (
        <div className="status">
          <p>
            Built {phase.report.nodeCount} {phase.report.nodeCount === 1 ? "layer" : "layers"}.
          </p>
          <WarningList warnings={phase.report.warnings} />
        </div>
      );
    case "failed":
      return (
        <div role="alert" className="status error">
          <p>The design could not be built.</p>
          <ul>
            {phase.messages.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
        </div>
      );
  }
}

interface WarningListProps {
  warnings: BuildWarning[];
}

function WarningList({ warnings }: WarningListProps) {
  if (warnings.length === 0) {
    return null;
  }
  return (
    <ul className="warnings">
      {warnings.map((warning, index) => (
        <li key={index}>
          <code>{warning.code}</code> {warning.message}
        </li>
      ))}
    </ul>
  );
}
