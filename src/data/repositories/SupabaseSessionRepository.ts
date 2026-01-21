import { supabase, Database, isSupabaseAvailable } from '../../config/supabase';
import { Session } from '../../domain/types';

type SessionRow = Database['public']['Tables']['sessions']['Row'];
type SessionInsert = Database['public']['Tables']['sessions']['Insert'];

export class SupabaseSessionRepository {
  async getRecentSessions(userId: string, limit: number = 10): Promise<Session[]> {
    if (!isSupabaseAvailable() || !supabase) {
      return [];
    }

    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map(this.toDomain);
  }

  async createSession(userId: string, session: {
    startedAt: Date;
    durationSeconds: number;
    completed: boolean;
  }): Promise<Session> {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Supabase is not available');
    }

    const insert: SessionInsert = {
      user_id: userId,
      started_at: session.startedAt.toISOString(),
      duration_seconds: session.durationSeconds,
      completed: session.completed,
    };

    const { data, error } = await supabase
      .from('sessions')
      .insert(insert)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create session: ${error?.message}`);
    }

    return this.toDomain(data);
  }

  async syncFromLocal(userId: string, sessions: Session[]): Promise<void> {
    if (!isSupabaseAvailable() || !supabase) {
      return;
    }

    const inserts: SessionInsert[] = sessions.map(s => ({
      id: s.id,
      user_id: userId,
      started_at: s.startedAt.toISOString(),
      duration_seconds: s.durationSeconds,
      completed: s.completed,
    }));

    const { error } = await supabase
      .from('sessions')
      .upsert(inserts);

    if (error) {
      throw new Error(`Failed to sync sessions: ${error.message}`);
    }
  }

  private toDomain(row: SessionRow): Session {
    return {
      id: row.id,
      startedAt: new Date(row.started_at),
      durationSeconds: row.duration_seconds,
      completed: row.completed,
    };
  }
}
