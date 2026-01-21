import { getDatabase, generateId } from '../sqlite-database';
import { DailyCheckin as CheckinDomain, Score } from '../../domain/types';
import { validateScore } from '../../domain/validation';

interface CheckinRow {
  id: string;
  date: string;
  energy: number;
  drive: number;
  mood: number;
  motivation: number;
  sleep_quality: number;
  sleep_hours: number | null;
  session_completed: number;
  note: string | null;
  created_at: string;
}

export class CheckinRepository {
  async getCheckinByDate(date: string): Promise<CheckinDomain | null> {
    const db = await getDatabase();
    const result = await db.getFirstAsync<CheckinRow>(
      'SELECT * FROM daily_checkins WHERE date = ?',
      [date]
    );

    if (!result) return null;
    return this.toDomain(result);
  }

  async getRecentCheckins(limit: number = 30): Promise<CheckinDomain[]> {
    const db = await getDatabase();
    const results = await db.getAllAsync<CheckinRow>(
      'SELECT * FROM daily_checkins ORDER BY date DESC LIMIT ?',
      [limit]
    );

    return results.map(this.toDomain);
  }

  async getCheckinsBetweenDates(startDate: string, endDate: string): Promise<CheckinDomain[]> {
    const db = await getDatabase();
    const results = await db.getAllAsync<CheckinRow>(
      'SELECT * FROM daily_checkins WHERE date >= ? AND date <= ? ORDER BY date DESC',
      [startDate, endDate]
    );

    return results.map(this.toDomain);
  }

  async createCheckin(data: {
    date: string;
    energy: Score;
    drive: Score;
    mood: Score;
    motivation: Score;
    sleepQuality: Score;
    sleepHours?: number;
    sessionCompleted: boolean;
    note?: string;
  }): Promise<CheckinDomain> {
    // Validate scores
    validateScore(data.energy);
    validateScore(data.drive);
    validateScore(data.mood);
    validateScore(data.motivation);
    validateScore(data.sleepQuality);

    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();

    // Use UPSERT to handle updates to existing check-ins
    await db.runAsync(
      `INSERT INTO daily_checkins
       (id, date, energy, drive, mood, motivation, sleep_quality, sleep_hours, session_completed, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET
         energy = excluded.energy,
         drive = excluded.drive,
         mood = excluded.mood,
         motivation = excluded.motivation,
         sleep_quality = excluded.sleep_quality,
         sleep_hours = excluded.sleep_hours,
         session_completed = excluded.session_completed,
         note = excluded.note,
         updated_at = excluded.updated_at`,
      [
        id,
        data.date,
        data.energy,
        data.drive,
        data.mood,
        data.motivation,
        data.sleepQuality,
        data.sleepHours ?? null,
        data.sessionCompleted ? 1 : 0,
        data.note || null,
        now,
        now
      ]
    );

    return {
      id,
      date: data.date,
      energy: data.energy,
      drive: data.drive,
      mood: data.mood,
      motivation: data.motivation,
      sleepQuality: data.sleepQuality,
      sleepHours: data.sleepHours,
      sessionCompleted: data.sessionCompleted,
      note: data.note,
      createdAt: new Date(now),
    };
  }

  async updateCheckin(id: string, updates: Partial<{
    energy: Score;
    drive: Score;
    mood: Score;
    motivation: Score;
    sleepQuality: Score;
    sessionCompleted: boolean;
    note: string;
  }>): Promise<CheckinDomain> {
    if (updates.energy !== undefined) validateScore(updates.energy);
    if (updates.drive !== undefined) validateScore(updates.drive);
    if (updates.mood !== undefined) validateScore(updates.mood);
    if (updates.motivation !== undefined) validateScore(updates.motivation);
    if (updates.sleepQuality !== undefined) validateScore(updates.sleepQuality);

    const db = await getDatabase();
    const now = new Date().toISOString();
    const setClauses: string[] = ['updated_at = ?', 'dirty = 1'];
    const values: any[] = [now];

    if (updates.energy !== undefined) {
      setClauses.push('energy = ?');
      values.push(updates.energy);
    }
    if (updates.drive !== undefined) {
      setClauses.push('drive = ?');
      values.push(updates.drive);
    }
    if (updates.mood !== undefined) {
      setClauses.push('mood = ?');
      values.push(updates.mood);
    }
    if (updates.motivation !== undefined) {
      setClauses.push('motivation = ?');
      values.push(updates.motivation);
    }
    if (updates.sleepQuality !== undefined) {
      setClauses.push('sleep_quality = ?');
      values.push(updates.sleepQuality);
    }
    if (updates.sessionCompleted !== undefined) {
      setClauses.push('session_completed = ?');
      values.push(updates.sessionCompleted ? 1 : 0);
    }
    if (updates.note !== undefined) {
      setClauses.push('note = ?');
      values.push(updates.note);
    }

    values.push(id);

    await db.runAsync(
      `UPDATE daily_checkins SET ${setClauses.join(', ')} WHERE id = ?`,
      values
    );

    const result = await db.getFirstAsync<CheckinRow>(
      'SELECT * FROM daily_checkins WHERE id = ?',
      [id]
    );

    if (!result) throw new Error('Checkin not found after update');
    return this.toDomain(result);
  }

  async deleteAll(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM daily_checkins');
  }

  private toDomain(row: CheckinRow): CheckinDomain {
    return {
      id: row.id,
      date: row.date,
      energy: row.energy as Score,
      drive: row.drive as Score,
      mood: row.mood as Score,
      motivation: (row.motivation || 3) as Score, // Default to 3 for existing data
      sleepQuality: row.sleep_quality as Score,
      sleepHours: row.sleep_hours ?? undefined,
      sessionCompleted: row.session_completed === 1,
      note: row.note || undefined,
      createdAt: new Date(row.created_at),
    };
  }
}
