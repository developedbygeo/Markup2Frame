import type { SettleOutcome } from "./types/index.ts";

const STILL_CAPTURE_CSS = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
  html {
    scrollbar-width: none !important;
  }
  ::-webkit-scrollbar {
    display: none !important;
  }
`;
const FRAMES_TO_WAIT = 2;
const SCROLL_STEPS_PER_VIEWPORT = 2;
const MAX_SCROLL_STEPS = 400;

export async function settle(timeoutInMilliseconds: number): Promise<SettleOutcome> {
  prepareForStillCapture();

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<SettleOutcome>((resolve) => {
    timeoutHandle = setTimeout(() => {
      resolve({ timedOut: true });
    }, timeoutInMilliseconds);
  });
  const ready = waitUntilRendered().then((): SettleOutcome => ({ timedOut: false }));

  const outcome = await Promise.race([ready, timeout]);
  clearTimeout(timeoutHandle);
  window.scrollTo(0, 0);
  return outcome;
}

function prepareForStillCapture(): void {
  const style = document.createElement("style");
  style.textContent = STILL_CAPTURE_CSS;
  document.head.append(style);
}

async function waitUntilRendered(): Promise<void> {
  await document.fonts.ready;
  await scrollThroughPage();
  await Promise.all(Array.from(document.images).map(waitForImage));
  await waitForFrames();
}

async function scrollThroughPage(): Promise<void> {
  const stepHeight = window.innerHeight / SCROLL_STEPS_PER_VIEWPORT;

  for (let step = 1; step <= MAX_SCROLL_STEPS; step += 1) {
    const position = step * stepHeight;
    if (position >= lastScrollPosition()) {
      break;
    }
    await scrollTo(position);
  }
  await scrollTo(lastScrollPosition());
  await scrollTo(0);
}

function lastScrollPosition(): number {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

async function scrollTo(position: number): Promise<void> {
  window.scrollTo(0, position);
  await waitForFrames();
  await nextTask();
}

async function waitForImage(image: HTMLImageElement): Promise<void> {
  try {
    await image.decode();
  } catch {
    return;
  }
}

async function waitForFrames(): Promise<void> {
  for (let frame = 0; frame < FRAMES_TO_WAIT; frame += 1) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  }
}

function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}
