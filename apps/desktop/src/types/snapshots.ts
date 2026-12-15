export interface Snapshot {
  id: string;
  createdAt: number;
  fileCount: number;
}

export interface SnapshotList {
  snapshots: Snapshot[];
  loadedAt: number;
  isLoading: boolean;
  restoringId: string | null;
  errorMessage: string | null;
  load: () => Promise<void>;
  restore: (id: string) => Promise<void>;
}
