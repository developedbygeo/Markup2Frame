const LINKS_THAT_WORK_OUTSIDE_THE_PAGE = /^(https?:\/\/|mailto:)\S+$/i;

export function externalLink(href: string | null | undefined): string | undefined {
  const target = href?.trim() ?? "";
  return LINKS_THAT_WORK_OUTSIDE_THE_PAGE.test(target) ? target : undefined;
}
