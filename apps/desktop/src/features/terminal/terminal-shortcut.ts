import { useEffect } from "react";

interface ShortcutKeys {
  ctrlKey: boolean;
  code: string;
}

export function isTerminalShortcut(keys: ShortcutKeys): boolean {
  return keys.ctrlKey && keys.code === "Backquote";
}

export function useTerminalShortcut(onToggle: () => void): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isTerminalShortcut(event)) {
        event.preventDefault();
        onToggle();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [onToggle]);
}
