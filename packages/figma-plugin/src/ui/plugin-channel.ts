import type { MainMessage, UiMessage } from "../types/index.ts";

export function sendToMain(message: UiMessage): void {
  parent.postMessage({ pluginMessage: message }, "*");
}

export function onMainMessage(handleMessage: (message: MainMessage) => void): () => void {
  const listener = (event: MessageEvent<{ pluginMessage?: MainMessage }>): void => {
    const message = event.data.pluginMessage;
    if (message !== undefined) {
      handleMessage(message);
    }
  };

  window.addEventListener("message", listener);
  return () => {
    window.removeEventListener("message", listener);
  };
}
