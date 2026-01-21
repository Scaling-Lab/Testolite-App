// Sync provider interface for future Supabase integration

export interface SyncProvider {
  initialize(): Promise<void>;
  sync(): Promise<void>;
  isEnabled(): boolean;
}

export class NoopSyncProvider implements SyncProvider {
  async initialize(): Promise<void> {
    // No-op implementation for local-only mode
  }

  async sync(): Promise<void> {
    // No-op implementation for local-only mode
  }

  isEnabled(): boolean {
    return false;
  }
}

// Future: SupabaseSyncProvider
// export class SupabaseSyncProvider implements SyncProvider {
//   async initialize(): Promise<void> { ... }
//   async sync(): Promise<void> { ... }
//   isEnabled(): boolean { return true; }
// }
