import 'react-native-url-polyfill/auto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Feature flag - defaults to false for local-only mode
// Can be changed at runtime via Dev Menu (stored in memory only)
export let ENABLE_SUPABASE = false;

// Runtime toggle for feature flag (memory only, resets on app restart)
export const setEnableSupabase = (enabled: boolean): void => {
  ENABLE_SUPABASE = enabled;
};

// Get configuration from environment variables (safely)
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

// Check if Supabase credentials are properly configured
export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.length > 0 &&
    supabaseAnonKey.length > 0 &&
    !supabaseUrl.includes('your-project') &&
    !supabaseAnonKey.includes('your-anon') &&
    supabaseUrl.startsWith('https://')
  );
};

// Check if Supabase is available (configured AND enabled)
export const isSupabaseAvailable = (): boolean => {
  return ENABLE_SUPABASE && isSupabaseConfigured();
};

// Create Supabase client ONLY if properly configured
// Otherwise, export null to prevent runtime crashes
export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

// Database types (matching our schema)
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          created_at: string;
          timezone: string;
          goal_primary: 'energy' | 'drive' | 'body' | 'confidence' | 'performance';
          reminders_enabled: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          created_at?: string;
          timezone?: string;
          goal_primary: 'energy' | 'drive' | 'body' | 'confidence' | 'performance';
          reminders_enabled?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          created_at?: string;
          timezone?: string;
          goal_primary?: 'energy' | 'drive' | 'body' | 'confidence' | 'performance';
          reminders_enabled?: boolean;
        };
      };
      daily_checkins: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          energy: number;
          drive: number;
          mood: number;
          sleep_quality: number;
          session_completed: boolean;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          energy: number;
          drive: number;
          mood: number;
          sleep_quality: number;
          session_completed?: boolean;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          energy?: number;
          drive?: number;
          mood?: number;
          sleep_quality?: number;
          session_completed?: boolean;
          note?: string | null;
          created_at?: string;
        };
      };
      sessions: {
        Row: {
          id: string;
          user_id: string;
          started_at: string;
          duration_seconds: number;
          completed: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          started_at: string;
          duration_seconds: number;
          completed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          started_at?: string;
          duration_seconds?: number;
          completed?: boolean;
          created_at?: string;
        };
      };
      recommendations: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          type: 'sleep' | 'consistency' | 'recovery' | 'maintain';
          title: string;
          body: string;
          status: 'new' | 'accepted' | 'dismissed';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          type: 'sleep' | 'consistency' | 'recovery' | 'maintain';
          title: string;
          body: string;
          status?: 'new' | 'accepted' | 'dismissed';
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          type?: 'sleep' | 'consistency' | 'recovery' | 'maintain';
          title?: string;
          body?: string;
          status?: 'new' | 'accepted' | 'dismissed';
          created_at?: string;
        };
      };
    };
  };
};
