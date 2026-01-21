import { supabase, Database, isSupabaseAvailable } from '../../config/supabase';
import { DailyCheckin, Score } from '../../domain/types';

type CheckinRow = Database['public']['Tables']['daily_checkins']['Row'];
type CheckinInsert = Database['public']['Tables']['daily_checkins']['Insert'];

export class SupabaseCheckinRepository {
  async getCheckinByDate(userId: string, date: string): Promise<DailyCheckin | null> {
    if (!isSupabaseAvailable() || !supabase) {
      return null;
    }

    const { data, error } = await supabase
      .from('daily_checkins')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date)
      .single();

    if (error || !data) return null;

    return this.toDomain(data);
  }

  async getRecentCheckins(userId: string, limit: number = 30): Promise<DailyCheckin[]> {
    if (!isSupabaseAvailable() || !supabase) {
      return [];
    }

    const { data, error } = await supabase
      .from('daily_checkins')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map(this.toDomain);
  }

  async createCheckin(userId: string, checkin: {
    date: string;
    energy: Score;
    drive: Score;
    mood: Score;
    sleepQuality: Score;
    sessionCompleted: boolean;
    note?: string;
  }): Promise<DailyCheckin> {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Supabase is not available');
    }

    const insert: CheckinInsert = {
      user_id: userId,
      date: checkin.date,
      energy: checkin.energy,
      drive: checkin.drive,
      mood: checkin.mood,
      sleep_quality: checkin.sleepQuality,
      session_completed: checkin.sessionCompleted,
      note: checkin.note || null,
    };

    const { data, error } = await supabase
      .from('daily_checkins')
      .insert(insert)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create check-in: ${error?.message}`);
    }

    return this.toDomain(data);
  }

  async syncFromLocal(userId: string, checkins: DailyCheckin[]): Promise<void> {
    if (!isSupabaseAvailable() || !supabase) {
      return;
    }

    // Upsert check-ins to Supabase
    const inserts: CheckinInsert[] = checkins.map(c => ({
      id: c.id,
      user_id: userId,
      date: c.date,
      energy: c.energy,
      drive: c.drive,
      mood: c.mood,
      sleep_quality: c.sleepQuality,
      session_completed: c.sessionCompleted,
      note: c.note || null,
      created_at: c.createdAt.toISOString(),
    }));

    const { error } = await supabase
      .from('daily_checkins')
      .upsert(inserts, { onConflict: 'user_id,date' });

    if (error) {
      throw new Error(`Failed to sync check-ins: ${error.message}`);
    }
  }

  private toDomain(row: CheckinRow): DailyCheckin {
    // Cast to any to handle motivation field which may not exist in older Supabase schema
    const rowAny = row as any;
    return {
      id: row.id,
      date: row.date,
      energy: row.energy as Score,
      drive: row.drive as Score,
      mood: row.mood as Score,
      motivation: (rowAny.motivation || row.drive || 3) as Score,
      sleepQuality: row.sleep_quality as Score,
      sessionCompleted: row.session_completed,
      note: row.note || undefined,
      createdAt: new Date(row.created_at),
    };
  }
}
