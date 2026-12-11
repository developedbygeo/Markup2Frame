import type { TerminalPreset, TerminalTabContent } from "@/types";

export const SHELL_PRESET: TerminalPreset = {
  id: "shell",
  label: "Shell",
  program: null,
  installCommand: null,
};

export const AGENT_PRESETS: TerminalPreset[] = [
  {
    id: "claude",
    label: "Claude Code",
    program: "claude",
    installCommand: "npm install -g @anthropic-ai/claude-code",
  },
  {
    id: "codex",
    label: "Codex",
    program: "codex",
    installCommand: "npm install -g @openai/codex",
  },
];

export function missingProgramHint(
  preset: Pick<TerminalPreset, "label" | "installCommand">,
): string {
  const howToInstall =
    preset.installCommand === null ? "" : ` Install it with "${preset.installCommand}", then`;
  return `${preset.label} is not installed.${howToInstall || " Install it, then"} open this tab again.`;
}

export function tabForPreset(preset: TerminalPreset): TerminalTabContent {
  return { title: preset.label, startupCommand: preset.program, localEndpoint: null };
}
