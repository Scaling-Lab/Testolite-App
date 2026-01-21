import { getDatabase, generateId } from '../sqlite-database';
import { Session as SessionDomain } from '../../domain/types';

interface SessionRow {
  id: string;
  started_at: string;
  duration_seconds: number;
  completed: number;
  created_at: string;
}

export class SessionRepository {
  async getRecentSessions(limit: number = 10): Promise<SessionDomain[]> {
    const db = await getDatabase();
    const results = await db.getAllAsync<SessionRow>(
      'SELECT * FROM sessions ORDER BY started_at DESC LIMIT ?',
      [limit]
    );

    return results.map(this.toDomain);
  }

  async createSession(data: {
    startedAt: Date;
    durationSeconds: number;
    completed: boolean;
  }): Promise<SessionDomain> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO sessions (id, started_at, duration_seconds, completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.startedAt.toISOString(),
        data.durationSeconds,
        data.completed ? 1 : 0,
        now,
        now
      ]
    );

    return {
      id,
      startedAt: data.startedAt,
      durationSeconds: data.durationSeconds,
      completed: data.completed,
    };
  }

  async updateSession(id: string, updates: Partial<{
    durationSeconds: number;
    completed: boolean;
  }>): Promise<SessionDomain> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const setClauses: string[] = ['updated_at = ?', 'dirty = 1'];
    const values: any[] = [now];

    if (updates.durationSeconds !== undefined) {
      setClauses.push('duration_seconds = ?');
      values.push(updates.durationSeconds);
    }
    if (updates.completed !== undefined) {
      setClauses.push('completed = ?');
      values.push(updates.completed ? 1 : 0);
    }

    values.push(id);

    await db.runAsync(
      `UPDATE sessions SET ${setClauses.join(', ')} WHERE id = ?`,
      values
    );

    const result = await db.getFirstAsync<SessionRow>(
      'SELECT * FROM sessions WHERE id = ?',
      [id]
    );

    if (!result) throw new Error('Session not found after update');
    return this.toDomain(result);
  }

  async deleteAll(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM sessions');
  }

  private toDomain(row: SessionRow): SessionDomain {
    return {
      id: row.id,
      startedAt: new Date(row.started_at),
      durationSeconds: row.duration_seconds,
      completed: row.completed === 1,
    };
  }
}
