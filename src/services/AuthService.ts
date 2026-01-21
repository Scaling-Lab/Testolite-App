import { supabase, isSupabaseAvailable } from '../config/supabase';
import { AuthError, User } from '@supabase/supabase-js';

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Create a not-configured error helper
const notConfiguredError = (): AuthError => {
  return new Error('Supabase is not configured or not enabled') as AuthError;
};

export class AuthService {
  async signUpWithEmail(email: string, password: string): Promise<{ user: User | null; error: AuthError | null }> {
    if (!isSupabaseAvailable() || !supabase) {
      return {
        user: null,
        error: notConfiguredError()
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    return { user: data.user, error };
  }

  async signInWithEmail(email: string, password: string): Promise<{ user: User | null; error: AuthError | null }> {
    if (!isSupabaseAvailable() || !supabase) {
      return {
        user: null,
        error: notConfiguredError()
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { user: data.user, error };
  }

  async signOut(): Promise<{ error: AuthError | null }> {
    if (!isSupabaseAvailable() || !supabase) {
      return { error: null }; // No-op if not configured
    }

    const { error } = await supabase.auth.signOut();
    return { error };
  }

  async getCurrentUser(): Promise<User | null> {
    if (!isSupabaseAvailable() || !supabase) {
      return null;
    }

    const { data: { user } } = await supabase.auth.getUser();
    return user;
  }

  async getSession() {
    if (!isSupabaseAvailable() || !supabase) {
      return null;
    }

    const { data: { session } } = await supabase.auth.getSession();
    return session;
  }

  // Listen for auth state changes
  onAuthStateChange(callback: (user: User | null) => void) {
    if (!isSupabaseAvailable() || !supabase) {
      // Return a no-op unsubscribe function
      return () => {};
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        callback(session?.user ?? null);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }

  async resetPassword(email: string): Promise<{ error: AuthError | null }> {
    if (!isSupabaseAvailable() || !supabase) {
      return {
        error: notConfiguredError()
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error };
  }

  async updatePassword(newPassword: string): Promise<{ error: AuthError | null }> {
    if (!isSupabaseAvailable() || !supabase) {
      return {
        error: notConfiguredError()
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    return { error };
  }
}
