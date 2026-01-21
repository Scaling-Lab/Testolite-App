// HabitLogService - Manages habit completion logs (separate from daily habit recommendations)
import { getDatabase, generateId } from '../data/sqlite-database';
import { format, startOfWeek, subDays } from 'date-fns';
import { HabitLog } from '../domain/types';

interface HabitLogRow {
  id: string;
  habit_id: string;
  date: string;
  status: string;
  created_at: string;
}

export class HabitLogService {
  // Get habit log for a specific habit and date
  async getHabitLog(habitId: string, date: string): Promise<HabitLog | null> {
    const db = await getDatabase();
    const result = await db.getFirstAsync<HabitLogRow>(
      'SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?',
      [habitId, date]
    );

    if (!result) return null;
    return this.toDomain(result);
  }

  // Get all habit logs for a specific date
  async getLogsForDate(date: string): Promise<HabitLog[]> {
    const db = await getDatabase();
    const results = await db.getAllAsync<HabitLogRow>(
      'SELECT * FROM habit_logs WHERE date = ?',
      [date]
    );

    return results.map(this.toDomain);
  }

  // Get weekly progress for a habit (count of 'done' logs in current week)
  async getWeeklyProgress(habitId: string): Promise<number> {
    const db = await getDatabase();
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');

    const result = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM habit_logs
       WHERE habit_id = ? AND date >= ? AND status = 'done'`,
      [habitId, weekStart]
    );

    return result?.count || 0;
  }

  // Toggle habit done status (mark done, or undo if already done today)
  async toggleHabitDone(habitId: string, date?: string): Promise<{ isDone: boolean }> {
    const db = await getDatabase();
    const targetDate = date || format(new Date(), 'yyyy-MM-dd');

    // Check if already logged for this date
    const existing = await db.getFirstAsync<HabitLogRow>(
      'SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?',
      [habitId, targetDate]
    );

    if (existing && existing.status === 'done') {
      // Already done - remove the log (undo)
      await db.runAsync(
        'DELETE FROM habit_logs WHERE habit_id = ? AND date = ?',
        [habitId, targetDate]
      );
      return { isDone: false };
    } else if (existing && existing.status === 'skip') {
      // Was skipped, now mark as done
      await db.runAsync(
        'UPDATE habit_logs SET status = ?, created_at = ? WHERE habit_id = ? AND date = ?',
        ['done', new Date().toISOString(), habitId, targetDate]
      );
      return { isDone: true };
    } else {
      // Not logged - mark as done
      await db.runAsync(
        `INSERT INTO habit_logs (id, habit_id, date, status, created_at)
         VALUES (?, ?, ?, 'done', ?)`,
        [generateId(), habitId, targetDate, new Date().toISOString()]
      );
      return { isDone: true };
    }
  }

  // Mark habit as skipped
  async skipHabit(habitId: string, date?: string): Promise<void> {
    const db = await getDatabase();
    const targetDate = date || format(new Date(), 'yyyy-MM-dd');

    // Use UPSERT to handle both insert and update
    await db.runAsync(
      `INSERT INTO habit_logs (id, habit_id, date, status, created_at)
       VALUES (?, ?, ?, 'skip', ?)
       ON CONFLICT(habit_id, date) DO UPDATE SET
         status = 'skip',
         created_at = excluded.created_at`,
      [generateId(), habitId, targetDate, new Date().toISOString()]
    );
  }

  // Get status of a habit for a specific date
  async getHabitStatus(habitId: string, date?: string): Promise<'done' | 'skip' | null> {
    const db = await getDatabase();
    const targetDate = date || format(new Date(), 'yyyy-MM-dd');

    const result = await db.getFirstAsync<{ status: string }>(
      'SELECT status FROM habit_logs WHERE habit_id = ? AND date = ?',
      [habitId, targetDate]
    );

    return result?.status as 'done' | 'skip' | null;
  }

  // Get multiple habit statuses for a date (more efficient)
  async getHabitStatusesForDate(date: string): Promise<Record<string, 'done' | 'skip'>> {
    const db = await getDatabase();

    const results = await db.getAllAsync<{ habit_id: string; status: string }>(
      'SELECT habit_id, status FROM habit_logs WHERE date = ?',
      [date]
    );

    const statusMap: Record<string, 'done' | 'skip'> = {};
    results.forEach(r => {
      statusMap[r.habit_id] = r.status as 'done' | 'skip';
    });

    return statusMap;
  }

  // Get recent habit completion counts (last N days)
  async getRecentCompletions(habitId: string, days: number = 7): Promise<number> {
    const db = await getDatabase();
    const cutoffDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

    const result = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM habit_logs
       WHERE habit_id = ? AND date > ? AND status = 'done'`,
      [habitId, cutoffDate]
    );

    return result?.count || 0;
  }

  private toDomain(row: HabitLogRow): HabitLog {
    return {
      id: row.id,
      habitId: row.habit_id,
      date: row.date,
      status: row.status as 'done' | 'skip',
      createdAt: new Date(row.created_at),
    };
  }
}
