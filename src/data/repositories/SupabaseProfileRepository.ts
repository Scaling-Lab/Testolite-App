import { supabase, Database, isSupabaseAvailable } from '../../config/supabase';
import { Profile, GoalType } from '../../domain/types';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export class SupabaseProfileRepository {
  async getProfile(userId: string): Promise<Profile | null> {
    if (!isSupabaseAvailable() || !supabase) {
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;

    return this.toDomain(data);
  }

  async createProfile(userId: string, profile: {
    timezone: string;
    goalPrimary: GoalType;
    remindersEnabled: boolean;
  }): Promise<Profile> {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Supabase is not available');
    }

    const insert: ProfileInsert = {
      user_id: userId,
      timezone: profile.timezone,
      goal_primary: profile.goalPrimary,
      reminders_enabled: profile.remindersEnabled,
    };

    const { data, error } = await supabase
      .from('profiles')
      .insert(insert)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create profile: ${error?.message}`);
    }

    return this.toDomain(data);
  }

  async updateProfile(userId: string, updates: Partial<{
    timezone: string;
    goalPrimary: GoalType;
    remindersEnabled: boolean;
  }>): Promise<Profile> {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Supabase is not available');
    }

    const update: ProfileUpdate = {};
    if (updates.timezone) update.timezone = updates.timezone;
    if (updates.goalPrimary) update.goal_primary = updates.goalPrimary;
    if (updates.remindersEnabled !== undefined) update.reminders_enabled = updates.remindersEnabled;

    const { data, error } = await supabase
      .from('profiles')
      .update(update)
      .eq('user_id', userId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update profile: ${error?.message}`);
    }

    return this.toDomain(data);
  }

  private toDomain(row: ProfileRow): Profile {
    return {
      id: row.id,
      createdAt: new Date(row.created_at),
      timezone: row.timezone,
      goalPrimary: row.goal_primary as GoalType,
      remindersEnabled: row.reminders_enabled,
    };
  }
}
