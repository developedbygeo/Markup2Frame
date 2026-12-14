const ADDRESSES_FIGMA_ACCEPTS = /^(https?:\/\/|mailto:)\S+$/i;

export function supportedHyperlink(link: string | undefined): string | null {
  const address = link?.trim() ?? "";
  return ADDRESSES_FIGMA_ACCEPTS.test(address) ? address : null;
}
