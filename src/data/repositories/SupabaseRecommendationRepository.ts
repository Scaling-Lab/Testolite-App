import { supabase, Database, isSupabaseAvailable } from '../../config/supabase';
import { Recommendation, RecommendationStatus } from '../../domain/types';

type RecommendationRow = Database['public']['Tables']['recommendations']['Row'];
type RecommendationInsert = Database['public']['Tables']['recommendations']['Insert'];
type RecommendationUpdate = Database['public']['Tables']['recommendations']['Update'];

export class SupabaseRecommendationRepository {
  async getRecommendationByDate(userId: string, date: string): Promise<Recommendation | null> {
    if (!isSupabaseAvailable() || !supabase) {
      return null;
    }

    const { data, error } = await supabase
      .from('recommendations')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date)
      .single();

    if (error || !data) return null;

    return this.toDomain(data);
  }

  async getRecentRecommendations(userId: string, limit: number = 7): Promise<Recommendation[]> {
    if (!isSupabaseAvailable() || !supabase) {
      return [];
    }

    const { data, error } = await supabase
      .from('recommendations')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map(this.toDomain);
  }

  async createRecommendation(userId: string, recommendation: {
    date: string;
    type: string;
    title: string;
    body: string;
    status: RecommendationStatus;
  }): Promise<Recommendation> {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Supabase is not available');
    }

    const insert: RecommendationInsert = {
      user_id: userId,
      date: recommendation.date,
      type: recommendation.type as any,
      title: recommendation.title,
      body: recommendation.body,
      status: recommendation.status,
    };

    const { data, error } = await supabase
      .from('recommendations')
      .insert(insert)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create recommendation: ${error?.message}`);
    }

    return this.toDomain(data);
  }

  async updateStatus(userId: string, id: string, status: RecommendationStatus): Promise<Recommendation> {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Supabase is not available');
    }

    const update: RecommendationUpdate = {
      status,
    };

    const { data, error } = await supabase
      .from('recommendations')
      .update(update)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update recommendation: ${error?.message}`);
    }

    return this.toDomain(data);
  }

  async syncFromLocal(userId: string, recommendations: Recommendation[]): Promise<void> {
    if (!isSupabaseAvailable() || !supabase) {
      return;
    }

    const inserts: RecommendationInsert[] = recommendations.map(r => ({
      id: r.id,
      user_id: userId,
      date: r.date,
      type: r.type,
      title: r.title,
      body: r.body,
      status: r.status,
      created_at: r.createdAt.toISOString(),
    }));

    const { error } = await supabase
      .from('recommendations')
      .upsert(inserts, { onConflict: 'user_id,date' });

    if (error) {
      throw new Error(`Failed to sync recommendations: ${error.message}`);
    }
  }

  private toDomain(row: RecommendationRow): Recommendation {
    return {
      id: row.id,
      date: row.date,
      type: row.type as any,
      title: row.title,
      body: row.body,
      status: row.status as RecommendationStatus,
      createdAt: new Date(row.created_at),
    };
  }
}
