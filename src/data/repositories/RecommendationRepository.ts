import { getDatabase, generateId } from '../sqlite-database';
import { Recommendation as RecommendationDomain, RecommendationStatus } from '../../domain/types';

interface RecommendationRow {
  id: string;
  date: string;
  type: string;
  title: string;
  body: string;
  status: string;
  created_at: string;
}

export class RecommendationRepository {
  async getRecommendationByDate(date: string): Promise<RecommendationDomain | null> {
    const db = await getDatabase();
    const result = await db.getFirstAsync<RecommendationRow>(
      'SELECT * FROM recommendations WHERE date = ?',
      [date]
    );

    if (!result) return null;
    return this.toDomain(result);
  }

  async getRecentRecommendations(limit: number = 7): Promise<RecommendationDomain[]> {
    const db = await getDatabase();
    const results = await db.getAllAsync<RecommendationRow>(
      'SELECT * FROM recommendations ORDER BY date DESC LIMIT ?',
      [limit]
    );

    return results.map(this.toDomain);
  }

  async createRecommendation(data: {
    date: string;
    type: string;
    title: string;
    body: string;
    status: RecommendationStatus;
  }): Promise<RecommendationDomain> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO recommendations (id, date, type, title, body, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, data.date, data.type, data.title, data.body, data.status, now, now]
    );

    return {
      id,
      date: data.date,
      type: data.type as any,
      title: data.title,
      body: data.body,
      status: data.status,
      createdAt: new Date(now),
    };
  }

  async updateStatus(id: string, status: RecommendationStatus): Promise<RecommendationDomain> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    await db.runAsync(
      'UPDATE recommendations SET status = ?, updated_at = ?, dirty = 1 WHERE id = ?',
      [status, now, id]
    );

    const result = await db.getFirstAsync<RecommendationRow>(
      'SELECT * FROM recommendations WHERE id = ?',
      [id]
    );

    if (!result) throw new Error('Recommendation not found after update');
    return this.toDomain(result);
  }

  async deleteAll(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM recommendations');
  }

  private toDomain(row: RecommendationRow): RecommendationDomain {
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
