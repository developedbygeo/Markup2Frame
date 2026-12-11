import { describe, expect, it } from "vitest";
import type { TerminalBackend, TerminalData, TerminalExit, TerminalLaunch } from "@/types";
import { openTerminalSession } from "./terminal-session";

const LAUNCH: TerminalLaunch = { size: { columns: 80, rows: 24 }, localEndpoint: null };
const TERMINAL_ID = 7;

interface FakeBackend extends TerminalBackend {
  calls: string[];
  emitData: (id: number, text: string) => void;
  emitExit: (id: number, exitCode: number | null) => void;
  finishSpawn: (outcome: number | Error) => void;
  listenerCount: () => number;
}

function fakeBackend(): FakeBackend {
  const calls: string[] = [];
  const dataHandlers = new Set<(data: TerminalData) => void>();
  const exitHandlers = new Set<(exit: TerminalExit) => void>();
  let finishSpawn: FakeBackend["finishSpawn"] = () => undefined;

  const record = (call: string): Promise<void> => {
    calls.push(call);
    return Promise.resolve();
  };

  return {
    calls,
    spawn: ({ size, localEndpoint }) =>
      new Promise<number>((resolve, reject) => {
        calls.push(`spawn ${size.columns}x${size.rows} ${localEndpoint ?? "no local server"}`);
        finishSpawn = (outcome) => {
          if (outcome instanceof Error) {
            reject(outcome);
          } else {
            resolve(outcome);
          }
        };
      }),
    write: (id, data) => record(`write ${id} ${JSON.stringify(data)}`),
    resize: (id, size) => record(`resize ${id} ${size.columns}x${size.rows}`),
    kill: (id) => record(`kill ${id}`),
    onData: (handleData) => {
      dataHandlers.add(handleData);
      return Promise.resolve(() => dataHandlers.delete(handleData));
    },
    onExit: (handleExit) => {
      exitHandlers.add(handleExit);
      return Promise.resolve(() => exitHandlers.delete(handleExit));
    },
    emitData: (id, text) => {
      dataHandlers.forEach((handle) => {
        handle({ id, dataBase64: btoa(text) });
      });
    },
    emitExit: (id, exitCode) => {
      exitHandlers.forEach((handle) => {
        handle({ id, exitCode });
      });
    },
    finishSpawn: (outcome) => {
      finishSpawn(outcome);
    },
    listenerCount: () => dataHandlers.size + exitHandlers.size,
  };
}

async function untilSpawnStarted(backend: FakeBackend): Promise<void> {
  while (!backend.calls.some((call) => call.startsWith("spawn"))) {
    await Promise.resolve();
  }
}

function collectingListeners() {
  const output: string[] = [];
  const exits: (number | null)[] = [];
  return {
    output,
    exits,
    listeners: {
      onOutput: (bytes: Uint8Array) => output.push(new TextDecoder().decode(bytes)),
      onExit: (exitCode: number | null) => exits.push(exitCode),
    },
  };
}

async function openSession(backend: FakeBackend) {
  const collected = collectingListeners();
  const opening = openTerminalSession(backend, LAUNCH, collected.listeners);
  await untilSpawnStarted(backend);
  backend.finishSpawn(TERMINAL_ID);
  return { session: await opening, ...collected };
}

describe("openTerminalSession", () => {
  it("starts a terminal of the requested size", async () => {
    const backend = fakeBackend();

    await openSession(backend);

    expect(backend.calls).toEqual(["spawn 80x24 no local server"]);
  });

  it("passes the local server address on when the tab runs on a local model", async () => {
    const backend = fakeBackend();
    const launch = { ...LAUNCH, localEndpoint: "http://localhost:1234" };

    const opening = openTerminalSession(backend, launch, collectingListeners().listeners);
    await untilSpawnStarted(backend);
    backend.finishSpawn(TERMINAL_ID);
    await opening;

    expect(backend.calls).toEqual(["spawn 80x24 http://localhost:1234"]);
  });

  it("delivers the output of its own terminal only", async () => {
    const backend = fakeBackend();
    const { output } = await openSession(backend);

    backend.emitData(TERMINAL_ID, "mine");
    backend.emitData(99, "someone else's");

    expect(output).toEqual(["mine"]);
  });

  it("does not lose output that arrives before the terminal id is known", async () => {
    const backend = fakeBackend();
    const { output, listeners } = collectingListeners();
    const opening = openTerminalSession(backend, LAUNCH, listeners);
    await untilSpawnStarted(backend);

    backend.emitData(TERMINAL_ID, "early prompt");
    backend.emitData(99, "another terminal");
    backend.finishSpawn(TERMINAL_ID);
    await opening;

    expect(output).toEqual(["early prompt"]);
  });

  it("reports the exit code of its own terminal", async () => {
    const backend = fakeBackend();
    const { exits } = await openSession(backend);

    backend.emitExit(99, 1);
    backend.emitExit(TERMINAL_ID, 0);

    expect(exits).toEqual([0]);
  });

  it("sends input and size changes to its terminal", async () => {
    const backend = fakeBackend();
    const { session } = await openSession(backend);

    await session.write("ls\r");
    await session.resize({ columns: 120, rows: 30 });

    expect(backend.calls.slice(1)).toEqual(['write 7 "ls\\r"', "resize 7 120x30"]);
  });

  it("kills the terminal and stops listening when closed", async () => {
    const backend = fakeBackend();
    const { session, output } = await openSession(backend);

    await session.close();
    backend.emitData(TERMINAL_ID, "after close");

    expect(backend.calls.at(-1)).toBe("kill 7");
    expect(backend.listenerCount()).toBe(0);
    expect(output).toEqual([]);
  });

  it("stops listening when the terminal cannot be started", async () => {
    const backend = fakeBackend();
    const opening = openTerminalSession(backend, LAUNCH, collectingListeners().listeners);
    await untilSpawnStarted(backend);

    backend.finishSpawn(new Error("no shell"));

    await expect(opening).rejects.toThrow("no shell");
    expect(backend.listenerCount()).toBe(0);
  });
});
