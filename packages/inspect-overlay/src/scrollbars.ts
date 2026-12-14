const HIDE_SCROLLBARS = `
  html { scrollbar-width: none; }
  html::-webkit-scrollbar { display: none; }
`;

export function hideScrollbars(): void {
  const style = document.createElement("style");
  style.textContent = HIDE_SCROLLBARS;
  document.head.append(style);
}
