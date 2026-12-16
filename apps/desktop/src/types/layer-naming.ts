export interface NameSuggestion {
  id: string;
  before: string;
  after: string;
}

export interface NamingProgress {
  answeredRequests: number;
  totalRequests: number;
  newSuggestions: NameSuggestion[];
}

export type RequestProgress = Pick<NamingProgress, "answeredRequests" | "totalRequests">;

export type LayerNamingState =
  | { status: "idle" }
  | { status: "suggesting"; progress: RequestProgress | null; suggestions: NameSuggestion[] }
  | { status: "reviewing"; suggestions: NameSuggestion[]; rejectedIds: string[] }
  | { status: "applying"; suggestions: NameSuggestion[]; rejectedIds: string[] }
  | { status: "applied"; renamedCount: number }
  | { status: "failed"; errorMessage: string };

export interface LayerNaming {
  state: LayerNamingState;
  suggest: () => Promise<void>;
  stop: () => void;
  reviewWhatArrived: () => void;
  toggleSuggestion: (id: string) => void;
  applyAccepted: () => Promise<void>;
}
