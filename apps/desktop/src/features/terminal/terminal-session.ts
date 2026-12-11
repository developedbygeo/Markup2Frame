import type {
  TerminalBackend,
  TerminalData,
  TerminalExit,
  TerminalSession,
  TerminalLaunch,
  TerminalSessionListeners,
} from "@/types";
import { decodeBase64 } from "./base64";

export async function openTerminalSession(
  backend: TerminalBackend,
  launch: TerminalLaunch,
  listeners: TerminalSessionListeners,
): Promise<TerminalSession> {
  let terminalId: number | null = null;
  const dataBeforeIdWasKnown: TerminalData[] = [];
  const exitsBeforeIdWasKnown: TerminalExit[] = [];

  const deliverData = (data: TerminalData): void => {
    if (data.id === terminalId) {
      listeners.onOutput(decodeBase64(data.dataBase64));
    }
  };
  const deliverExit = (exit: TerminalExit): void => {
    if (exit.id === terminalId) {
      listeners.onExit(exit.exitCode);
    }
  };

  const stopData = await backend.onData((data) => {
    if (terminalId === null) {
      dataBeforeIdWasKnown.push(data);
    } else {
      deliverData(data);
    }
  });
  const stopExit = await backend.onExit((exit) => {
    if (terminalId === null) {
      exitsBeforeIdWasKnown.push(exit);
    } else {
      deliverExit(exit);
    }
  });
  const stopListening = (): void => {
    stopData();
    stopExit();
  };

  try {
    terminalId = await backend.spawn(launch);
  } catch (thrown) {
    stopListening();
    throw thrown;
  }
  const id = terminalId;
  dataBeforeIdWasKnown.forEach(deliverData);
  exitsBeforeIdWasKnown.forEach(deliverExit);

  return {
    write: (data) => backend.write(id, data),
    resize: (newSize) => backend.resize(id, newSize),
    close: () => {
      stopListening();
      return backend.kill(id);
    },
  };
}
