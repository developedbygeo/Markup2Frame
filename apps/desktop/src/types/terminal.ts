export interface TerminalData {
  id: number;
  dataBase64: string;
}

export interface TerminalExit {
  id: number;
  exitCode: number | null;
}

export interface TerminalSize {
  columns: number;
  rows: number;
}

export interface TerminalLaunch {
  size: TerminalSize;
  localEndpoint: string | null;
}

export type StopListening = () => void;

export interface TerminalBackend {
  spawn: (launch: TerminalLaunch) => Promise<number>;
  write: (id: number, data: string) => Promise<void>;
  resize: (id: number, size: TerminalSize) => Promise<void>;
  kill: (id: number) => Promise<void>;
  onData: (handleData: (data: TerminalData) => void) => Promise<StopListening>;
  onExit: (handleExit: (exit: TerminalExit) => void) => Promise<StopListening>;
}

export interface TerminalSessionListeners {
  onOutput: (bytes: Uint8Array) => void;
  onExit: (exitCode: number | null) => void;
}

export interface TerminalSession {
  write: (data: string) => Promise<void>;
  resize: (size: TerminalSize) => Promise<void>;
  close: () => Promise<void>;
}

export interface TerminalPreset {
  id: string;
  label: string;
  program: string | null;
  installCommand: string | null;
}

export interface TerminalTabContent {
  title: string;
  startupCommand: string | null;
  localEndpoint: string | null;
}

export interface TerminalTab extends TerminalTabContent {
  key: number;
}

export interface TerminalTabs {
  tabs: TerminalTab[];
  activeKey: number | null;
  nextKey: number;
}

export type TerminalTabsEvent =
  | { type: "opened"; tab: TerminalTabContent }
  | { type: "closed"; key: number }
  | { type: "activated"; key: number };
