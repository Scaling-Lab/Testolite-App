import { SyncProvider } from './SyncProvider';
import { isSupabaseConfigured, isSupabaseAvailable, ENABLE_SUPABASE } from '../config/supabase';
import * as SecureStore from 'expo-secure-store';

const SYNC_ENABLED_KEY = 'testolite_sync_enabled';
const LAST_SYNC_KEY = 'testolite_last_sync';

/**
 * SupabaseSyncProvider - Stub implementation for Expo Go compatibility
 *
 * Note: Full sync functionality requires WatermelonDB which is not compatible
 * with Expo Go. This stub allows the app to run without crashing.
 * For full sync support, use a development build with native modules.
 */
export class SupabaseSyncProvider implements SyncProvider {
  private syncEnabled: boolean = false;

  async initialize(): Promise<void> {
    // Check if Supabase is available (configured AND feature flag enabled)
    if (!ENABLE_SUPABASE || !isSupabaseConfigured()) {
      console.log('Supabase not available, sync disabled (local-only mode)');
      this.syncEnabled = false;
      return;
    }

    // Check if sync is enabled in settings
    const enabled = await SecureStore.getItemAsync(SYNC_ENABLED_KEY);
    this.syncEnabled = enabled === 'true';

    if (this.syncEnabled) {
      console.log('Supabase sync initialized (stub - full sync requires dev build)');
    }
  }

  async sync(): Promise<void> {
    if (!this.syncEnabled || !isSupabaseAvailable()) {
      return;
    }

    // Stub: In Expo Go, we can't sync because WatermelonDB isn't available
    console.log('Sync skipped: Full sync requires a development build with WatermelonDB');
  }

  isEnabled(): boolean {
    return this.syncEnabled && isSupabaseAvailable();
  }

  async enable(): Promise<void> {
    if (!ENABLE_SUPABASE) {
      throw new Error('Supabase feature flag is disabled. Enable it in the Dev Menu first.');
    }
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is not configured. Please set up your .env file with valid credentials.');
    }

    // Note: Even if enabled, sync won't work in Expo Go
    console.warn('Note: Full sync functionality requires a development build with native modules.');

    this.syncEnabled = true;
    await SecureStore.setItemAsync(SYNC_ENABLED_KEY, 'true');
  }

  async disable(): Promise<void> {
    this.syncEnabled = false;
    await SecureStore.setItemAsync(SYNC_ENABLED_KEY, 'false');
  }

  async getLastSyncTime(): Promise<Date | null> {
    const lastSync = await SecureStore.getItemAsync(LAST_SYNC_KEY);
    return lastSync ? new Date(lastSync) : null;
  }
}

// Singleton instance
let syncProviderInstance: SupabaseSyncProvider | null = null;

export const getSupabaseSyncProvider = (): SupabaseSyncProvider => {
  if (!syncProviderInstance) {
    syncProviderInstance = new SupabaseSyncProvider();
  }
  return syncProviderInstance;
};
