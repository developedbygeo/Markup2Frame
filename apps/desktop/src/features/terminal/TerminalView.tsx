import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { useEffect, useRef, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { terminalBackend } from "@/api/terminal";
import type { TerminalSession } from "@/types";
import { openTerminalSession } from "./terminal-session";
import { isTerminalShortcut } from "./terminal-shortcut";

const TERMINAL_FONT = 'Consolas, "Cascadia Mono", Menlo, monospace';
const TERMINAL_FONT_SIZE = 13;

interface TerminalViewProps {
  startupCommand: string | null;
  localEndpoint: string | null;
  isActive: boolean;
}

export function TerminalView({ startupCommand, localEndpoint, isActive }: TerminalViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (host === null) {
      return;
    }

    const terminal = new Terminal({ fontFamily: TERMINAL_FONT, fontSize: TERMINAL_FONT_SIZE });
    const fitToHost = new FitAddon();
    terminal.loadAddon(fitToHost);
    terminal.open(host);
    fitToHost.fit();
    terminal.attachCustomKeyEventHandler((event) => !isTerminalShortcut(event));
    terminalRef.current = terminal;

    let session: TerminalSession | null = null;
    let wasClosed = false;
    const currentSize = () => ({ columns: terminal.cols, rows: terminal.rows });

    openTerminalSession(
      terminalBackend,
      { size: currentSize(), localEndpoint },
      {
        onOutput: (bytes) => {
          terminal.write(bytes);
        },
        onExit: (exitCode) => {
          const withCode = exitCode === null ? "" : ` with code ${exitCode}`;
          terminal.write(`\r\n[The shell exited${withCode}. Close this tab.]\r\n`);
        },
      },
    ).then(
      (opened) => {
        if (wasClosed) {
          void opened.close();
          return;
        }
        session = opened;
        if (startupCommand !== null) {
          void opened.write(`${startupCommand}\r`);
        }
      },
      (thrown: unknown) => {
        setErrorMessage(errorMessageOf(thrown));
      },
    );

    const typing = terminal.onData((data) => {
      void session?.write(data);
    });
    const hostResizing = new ResizeObserver(() => {
      const isHidden = host.clientWidth === 0 || host.clientHeight === 0;
      if (!isHidden) {
        fitToHost.fit();
        void session?.resize(currentSize());
      }
    });
    hostResizing.observe(host);

    return () => {
      wasClosed = true;
      hostResizing.disconnect();
      typing.dispose();
      void session?.close();
      terminal.dispose();
      terminalRef.current = null;
    };
  }, [startupCommand, localEndpoint]);

  useEffect(() => {
    if (isActive) {
      terminalRef.current?.focus();
    }
  }, [isActive]);

  return (
    <div className={isActive ? "flex h-full min-h-0 flex-col" : "hidden"}>
      {errorMessage !== null && (
        <p role="alert" className="border-b px-3 py-2 text-sm text-destructive">
          {errorMessage}
        </p>
      )}
      <div ref={hostRef} className="min-h-0 flex-1 overflow-hidden bg-black px-2 py-1" />
    </div>
  );
}
