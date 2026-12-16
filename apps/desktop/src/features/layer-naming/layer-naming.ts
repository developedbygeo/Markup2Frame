import type { NameSuggestion, RequestProgress } from "@/types";

export function progressLabel(progress: RequestProgress | null, suggestionCount: number): string {
  if (progress === null || progress.totalRequests <= 1) {
    return "Asking the local model for names…";
  }
  const currentRequest = Math.min(progress.answeredRequests + 1, progress.totalRequests);
  const arrived = suggestionCount === 1 ? "1 name so far" : `${suggestionCount} names so far`;
  return `Asking the local model for names… part ${currentRequest} of ${progress.totalRequests}, ${arrived}`;
}

export function acceptedNames(
  suggestions: NameSuggestion[],
  rejectedIds: string[],
): Record<string, string> {
  const accepted = suggestions.filter((suggestion) => !rejectedIds.includes(suggestion.id));
  return Object.fromEntries(accepted.map((suggestion) => [suggestion.id, suggestion.after]));
}

export function withToggled(rejectedIds: string[], id: string): string[] {
  return rejectedIds.includes(id)
    ? rejectedIds.filter((rejectedId) => rejectedId !== id)
    : [...rejectedIds, id];
}
