import { listen } from "@tauri-apps/api/event";
import type { TerminalBackend, TerminalData, TerminalExit } from "@/types";
import { callBackend } from "./call-backend";

const DATA_EVENT = "pty://data";
const EXIT_EVENT = "pty://exit";

export const terminalBackend: TerminalBackend = {
  spawn: ({ size, localEndpoint }) => callBackend<number>("pty_spawn", { ...size, localEndpoint }),
  write: (id, data) => callBackend("pty_write", { id, data }),
  resize: (id, size) => callBackend("pty_resize", { id, ...size }),
  kill: (id) => callBackend("pty_kill", { id }),
  onData: (handleData) =>
    listen<TerminalData>(DATA_EVENT, (event) => {
      handleData(event.payload);
    }),
  onExit: (handleExit) =>
    listen<TerminalExit>(EXIT_EVENT, (event) => {
      handleExit(event.payload);
    }),
};

export function isProgramInstalled(program: string): Promise<boolean> {
  return callBackend<boolean>("pty_program_installed", { program });
}
