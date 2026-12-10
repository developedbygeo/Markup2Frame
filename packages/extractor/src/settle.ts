import type { SettleOutcome } from "./types/index.ts";

const FREEZE_MOTION_CSS = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
`;
const FRAMES_TO_WAIT = 2;

export async function settle(timeoutInMilliseconds: number): Promise<SettleOutcome> {
  freezeMotion();

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<SettleOutcome>((resolve) => {
    timeoutHandle = setTimeout(() => {
      resolve({ timedOut: true });
    }, timeoutInMilliseconds);
  });
  const ready = waitUntilRendered().then((): SettleOutcome => ({ timedOut: false }));

  const outcome = await Promise.race([ready, timeout]);
  clearTimeout(timeoutHandle);
  return outcome;
}

function freezeMotion(): void {
  const style = document.createElement("style");
  style.textContent = FREEZE_MOTION_CSS;
  document.head.append(style);
}

async function waitUntilRendered(): Promise<void> {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images).map(waitForImage));
  for (let frame = 0; frame < FRAMES_TO_WAIT; frame += 1) {
    await nextAnimationFrame();
  }
}

async function waitForImage(image: HTMLImageElement): Promise<void> {
  try {
    await image.decode();
  } catch {
    return;
  }
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}
