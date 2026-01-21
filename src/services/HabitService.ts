// Enhanced Habit Service with regeneration logic and anti-repetition

import { getDatabase, generateId } from '../data/sqlite-database';
import { CheckinService } from './CheckinService';
import { HABIT_LIBRARY, HabitTemplate, getHabitById } from '../domain/habitLibrary';
import { format, subDays, startOfWeek, parseISO } from 'date-fns';
import { DailyCheckin } from '../domain/types';

export interface TodayHabit {
  id: string;
  habitId: string;
  template: HabitTemplate;
  isCompleted: boolean;
  isSkipped: boolean;
  completedAt?: string;
  isMicroVersion: boolean;
}

export interface WeeklyHabitProgress {
  habitId: string;
  template: HabitTemplate;
  completions: number;
  target: number;
}

export class HabitService {
  private checkinService = new CheckinService();

  // Get today's habits with status
  async getTodayHabits(): Promise<TodayHabit[]> {
    const db = await getDatabase();
    const today = format(new Date(), 'yyyy-MM-dd');

    const record = await db.getFirstAsync<{
      habits_json: string;
      status_json: string;
    }>(
      'SELECT habits_json, status_json FROM habit_recommendations WHERE date = ?',
      [today]
    );

    if (!record) {
      return await this.generateTodayHabits();
    }

    const habitIds: string[] = JSON.parse(record.habits_json);
    const statusMap: Record<string, { completed: boolean; skipped: boolean; completedAt?: string }> =
      JSON.parse(record.status_json);

    return habitIds.map((habitId) => {
      const template = getHabitById(habitId);
      const status = statusMap[habitId] || { completed: false, skipped: false };

      return {
        id: `${today}-${habitId}`,
        habitId,
        template: template!,
        isCompleted: status.completed,
        isSkipped: status.skipped,
        completedAt: status.completedAt,
        isMicroVersion: false,
      };
    }).filter(h => h.template);
  }

  // Generate habits for today based on recent check-ins
  async generateTodayHabits(forceRegenerate = false): Promise<TodayHabit[]> {
    const db = await getDatabase();
    const today = format(new Date(), 'yyyy-MM-dd');

    if (!forceRegenerate) {
      const existing = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM habit_recommendations WHERE date = ?',
        [today]
      );
      if (existing) {
        return this.getTodayHabits();
      }
    }

    const recentCheckins = await this.checkinService.getRecentCheckins(7);
    const todayCheckin = await this.checkinService.getTodayCheckin();
    const recentHistory = await this.getRecentHabitHistory(2);
    const triggers = this.analyzePatterns(recentCheckins, todayCheckin);
    const selectedHabits = this.selectHabits(triggers, recentHistory, 3);

    const id = generateId();
    const habitIds = selectedHabits.map(h => h.id);

    if (forceRegenerate) {
      await db.runAsync('DELETE FROM habit_recommendations WHERE date = ?', [today]);
    }

    await db.runAsync(
      `INSERT INTO habit_recommendations (id, date, habits_json, status_json, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [id, today, JSON.stringify(habitIds), '{}', new Date().toISOString()]
    );

    for (const habit of selectedHabits) {
      await db.runAsync(
        'INSERT INTO habit_history (id, habit_id, date_shown, created_at) VALUES (?, ?, ?, ?)',
        [generateId(), habit.id, today, new Date().toISOString()]
      );
    }

    return selectedHabits.map((template) => ({
      id: `${today}-${template.id}`,
      habitId: template.id,
      template,
      isCompleted: false,
      isSkipped: false,
      isMicroVersion: false,
    }));
  }

  // Regenerate habits after action
  async regenerateIfNeeded(action: 'checkin' | 'complete' | 'skip'): Promise<TodayHabit[]> {
    if (action === 'checkin') {
      return this.generateTodayHabits(true);
    }

    const currentHabits = await this.getTodayHabits();
    const incompleteCount = currentHabits.filter(h => !h.isCompleted && !h.isSkipped).length;

    if (incompleteCount < 2) {
      const recentHistory = await this.getRecentHabitHistory(2);
      const currentIds = currentHabits.map(h => h.habitId);
      const recentCheckins = await this.checkinService.getRecentCheckins(7);
      const todayCheckin = await this.checkinService.getTodayCheckin();
      const triggers = this.analyzePatterns(recentCheckins, todayCheckin);

      const newHabit = this.selectHabits(
        triggers,
        [...recentHistory, ...currentIds],
        1
      )[0];

      if (newHabit) {
        await this.addHabitToToday(newHabit.id);
      }
    }

    return this.getTodayHabits();
  }

  private async addHabitToToday(habitId: string): Promise<void> {
    const db = await getDatabase();
    const today = format(new Date(), 'yyyy-MM-dd');

    const record = await db.getFirstAsync<{ habits_json: string }>(
      'SELECT habits_json FROM habit_recommendations WHERE date = ?',
      [today]
    );

    if (record) {
      const habitIds: string[] = JSON.parse(record.habits_json);
      if (!habitIds.includes(habitId)) {
        habitIds.push(habitId);
        await db.runAsync(
          'UPDATE habit_recommendations SET habits_json = ? WHERE date = ?',
          [JSON.stringify(habitIds), today]
        );

        await db.runAsync(
          'INSERT INTO habit_history (id, habit_id, date_shown, created_at) VALUES (?, ?, ?, ?)',
          [generateId(), habitId, today, new Date().toISOString()]
        );
      }
    }
  }

  private analyzePatterns(
    checkins: DailyCheckin[],
    todayCheckin: DailyCheckin | null
  ): {
    lowSleep: boolean;
    lowEnergy: boolean;
    lowDrive: boolean;
    lowMood: boolean;
    missedProtocol: boolean;
    weekendDrop: boolean;
  } {
    if (checkins.length === 0) {
      return {
        lowSleep: false,
        lowEnergy: false,
        lowDrive: false,
        lowMood: false,
        missedProtocol: true,
        weekendDrop: false,
      };
    }

    const avgSleep = checkins.reduce((s, c) => s + c.sleepQuality, 0) / checkins.length;
    const avgEnergy = checkins.reduce((s, c) => s + c.energy, 0) / checkins.length;
    const avgDrive = checkins.reduce((s, c) => s + c.drive, 0) / checkins.length;
    const avgMood = checkins.reduce((s, c) => s + c.mood, 0) / checkins.length;

    const recentProtocol = checkins.slice(0, 3);
    const protocolRate = recentProtocol.length > 0
      ? recentProtocol.filter(c => c.sessionCompleted).length / recentProtocol.length
      : 0;

    const weekendCheckins = checkins.filter(c => {
      const day = parseISO(c.date).getDay();
      return day === 0 || day === 6;
    });
    const weekdayCheckins = checkins.filter(c => {
      const day = parseISO(c.date).getDay();
      return day !== 0 && day !== 6;
    });

    const weekendProtocolRate = weekendCheckins.length > 0
      ? weekendCheckins.filter(c => c.sessionCompleted).length / weekendCheckins.length
      : 1;
    const weekdayProtocolRate = weekdayCheckins.length > 0
      ? weekdayCheckins.filter(c => c.sessionCompleted).length / weekdayCheckins.length
      : 1;

    const currentSleep = todayCheckin?.sleepQuality ?? avgSleep;
    const currentEnergy = todayCheckin?.energy ?? avgEnergy;
    const currentDrive = todayCheckin?.drive ?? avgDrive;
    const currentMood = todayCheckin?.mood ?? avgMood;

    return {
      lowSleep: currentSleep < 3 || avgSleep < 3,
      lowEnergy: currentEnergy < 3 || avgEnergy < 3,
      lowDrive: currentDrive < 3 || avgDrive < 3,
      lowMood: currentMood < 3 || avgMood < 3,
      missedProtocol: protocolRate < 0.5,
      weekendDrop: weekdayProtocolRate - weekendProtocolRate > 0.3,
    };
  }

  private selectHabits(
    triggers: ReturnType<typeof this.analyzePatterns>,
    recentHabitIds: string[],
    count: number
  ): HabitTemplate[] {
    const selected: HabitTemplate[] = [];
    const usedCategories = new Set<string>();

    const scoredHabits = HABIT_LIBRARY.map(habit => {
      let score = 0;

      if (triggers.lowSleep && habit.triggers.lowSleep) score += 3;
      if (triggers.lowEnergy && habit.triggers.lowEnergy) score += 3;
      if (triggers.lowDrive && habit.triggers.lowDrive) score += 3;
      if (triggers.lowMood && habit.triggers.lowMood) score += 3;
      if (triggers.missedProtocol && habit.triggers.missedProtocol) score += 2;
      if (triggers.weekendDrop && habit.triggers.weekendDrop) score += 2;

      if (recentHabitIds.includes(habit.id) && !habit.isCritical) {
        score -= 10;
      }

      if (habit.difficulty === 'easy') score += 1;

      return { habit, score };
    });

    scoredHabits.sort((a, b) => b.score - a.score);

    for (const { habit, score } of scoredHabits) {
      if (selected.length >= count) break;
      if (score < 0) continue;

      if (usedCategories.has(habit.category) && selected.length < count - 1) {
        continue;
      }

      selected.push(habit);
      usedCategories.add(habit.category);
    }

    if (selected.length < count) {
      for (const { habit, score } of scoredHabits) {
        if (selected.length >= count) break;
        if (!selected.find(s => s.id === habit.id) && score >= 0) {
          selected.push(habit);
        }
      }
    }

    return selected;
  }

  private async getRecentHabitHistory(days: number): Promise<string[]> {
    const db = await getDatabase();
    const cutoffDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

    const results = await db.getAllAsync<{ habit_id: string }>(
      'SELECT DISTINCT habit_id FROM habit_history WHERE date_shown > ?',
      [cutoffDate]
    );

    return results.map(r => r.habit_id);
  }

  async updateHabitStatus(
    habitId: string,
    status: 'complete' | 'skip' | 'uncomplete'
  ): Promise<void> {
    const db = await getDatabase();
    const today = format(new Date(), 'yyyy-MM-dd');

    const record = await db.getFirstAsync<{ status_json: string }>(
      'SELECT status_json FROM habit_recommendations WHERE date = ?',
      [today]
    );

    if (record) {
      const statusMap: Record<string, { completed: boolean; skipped: boolean; completedAt?: string }> =
        JSON.parse(record.status_json);

      if (status === 'complete') {
        statusMap[habitId] = {
          completed: true,
          skipped: false,
          completedAt: new Date().toISOString(),
        };

        await db.runAsync(
          `INSERT INTO habit_completions (id, habit_id, date, completed, completed_at, created_at)
           VALUES (?, ?, ?, 1, ?, ?)`,
          [generateId(), habitId, today, new Date().toISOString(), new Date().toISOString()]
        );
      } else if (status === 'skip') {
        statusMap[habitId] = { completed: false, skipped: true };

        await db.runAsync(
          `INSERT INTO habit_completions (id, habit_id, date, skipped, created_at)
           VALUES (?, ?, ?, 1, ?)`,
          [generateId(), habitId, today, new Date().toISOString()]
        );
      } else {
        statusMap[habitId] = { completed: false, skipped: false };
      }

      await db.runAsync(
        'UPDATE habit_recommendations SET status_json = ?, updated_at = ? WHERE date = ?',
        [JSON.stringify(statusMap), new Date().toISOString(), today]
      );
    }
  }

  async getWeeklyHabitStreaks(): Promise<{ habitId: string; streak: number }[]> {
    const db = await getDatabase();
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');

    // Use habit_logs table for consistency with HabitLogService
    const results = await db.getAllAsync<{ habit_id: string; count: number }>(
      `SELECT habit_id, COUNT(*) as count FROM habit_logs
       WHERE date >= ? AND status = 'done'
       GROUP BY habit_id
       ORDER BY count DESC`,
      [weekStart]
    );

    return results.map(r => ({ habitId: r.habit_id, streak: r.count }));
  }

  async getHabitCalendar(): Promise<{ date: string; completedCount: number }[]> {
    const db = await getDatabase();
    const cutoffDate = format(subDays(new Date(), 14), 'yyyy-MM-dd');

    // Use habit_logs table for consistency
    const results = await db.getAllAsync<{ date: string; count: number }>(
      `SELECT date, COUNT(*) as count FROM habit_logs
       WHERE date > ? AND status = 'done'
       GROUP BY date
       ORDER BY date ASC`,
      [cutoffDate]
    );

    return results.map(r => ({ date: r.date, completedCount: r.count }));
  }

  async getCoreWeeklyHabits(): Promise<string[]> {
    const db = await getDatabase();
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');

    const record = await db.getFirstAsync<{ habit_ids_json: string }>(
      'SELECT habit_ids_json FROM core_weekly_habits WHERE week_start = ?',
      [weekStart]
    );

    return record ? JSON.parse(record.habit_ids_json) : [];
  }

  async setCoreWeeklyHabits(habitIds: string[]): Promise<void> {
    const db = await getDatabase();
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const now = new Date().toISOString();

    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM core_weekly_habits WHERE week_start = ?',
      [weekStart]
    );

    if (existing) {
      await db.runAsync(
        'UPDATE core_weekly_habits SET habit_ids_json = ?, updated_at = ? WHERE week_start = ?',
        [JSON.stringify(habitIds), now, weekStart]
      );
    } else {
      await db.runAsync(
        `INSERT INTO core_weekly_habits (id, week_start, habit_ids_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        [generateId(), weekStart, JSON.stringify(habitIds), now, now]
      );
    }
  }

  async getCoreWeeklyProgress(): Promise<WeeklyHabitProgress[]> {
    let coreHabitIds = await this.getCoreWeeklyHabits();

    // Auto-generate core habits if none exist
    if (coreHabitIds.length === 0) {
      coreHabitIds = await this.autoGenerateCoreHabits();
    }

    if (coreHabitIds.length === 0) return [];

    const db = await getDatabase();
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');

    const progress: WeeklyHabitProgress[] = [];

    for (const habitId of coreHabitIds) {
      const template = getHabitById(habitId);
      if (!template) continue;

      // Read from habit_logs table (used by HabitLogService)
      const result = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM habit_logs
         WHERE habit_id = ? AND date >= ? AND status = 'done'`,
        [habitId, weekStart]
      );

      progress.push({
        habitId,
        template,
        completions: result?.count || 0,
        target: 4, // Default weekly target is 4 days
      });
    }

    return progress;
  }

  // Auto-generate 3 core habits based on user patterns or defaults
  private async autoGenerateCoreHabits(): Promise<string[]> {
    const recentCheckins = await this.checkinService.getRecentCheckins(7);
    const todayCheckin = await this.checkinService.getTodayCheckin();
    const triggers = this.analyzePatterns(recentCheckins, todayCheckin);

    // Select 3 habits that are most relevant
    const selectedHabits = this.selectHabits(triggers, [], 3);
    const habitIds = selectedHabits.map(h => h.id);

    // Save them as core weekly habits
    if (habitIds.length > 0) {
      await this.setCoreWeeklyHabits(habitIds);
    }

    return habitIds;
  }

  async getTodayStats(): Promise<{ completed: number; total: number }> {
    const habits = await this.getTodayHabits();
    return {
      completed: habits.filter(h => h.isCompleted).length,
      total: habits.length,
    };
  }

  // Legacy compatibility
  async getCompletionStats(): Promise<{
    totalHabits: number;
    completedHabits: number;
    completionRate: number;
  }> {
    const db = await getDatabase();
    const cutoffDate = format(subDays(new Date(), 30), 'yyyy-MM-dd');

    const total = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM habit_completions WHERE date > ?',
      [cutoffDate]
    );

    const completed = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM habit_completions WHERE date > ? AND completed = 1',
      [cutoffDate]
    );

    const totalCount = total?.count || 0;
    const completedCount = completed?.count || 0;

    return {
      totalHabits: totalCount,
      completedHabits: completedCount,
      completionRate: totalCount > 0 ? completedCount / totalCount : 0,
    };
  }
}
