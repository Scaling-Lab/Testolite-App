// Milestone Service - Streaks, milestones, and weekly reviews

import { getDatabase, generateId } from '../data/sqlite-database';
import { CheckinService } from './CheckinService';
import { format, subDays, startOfWeek, endOfWeek, differenceInDays } from 'date-fns';
import { DailyCheckin } from '../domain/types';

export interface Milestone {
  id: string;
  type: 'protocol_streak' | 'checkin_streak';
  value: number;
  achievedAt: string;
}

export interface WeeklyReview {
  id: string;
  weekStart: string;
  weekEnd: string;
  insights: WeeklyInsight[];
  preferences: { [key: string]: string };
  dismissed: boolean;
}

export interface WeeklyInsight {
  type: 'limiter' | 'improver' | 'pattern';
  message: string;
  metric?: string;
  suggestion?: string;
}

export const MILESTONE_THRESHOLDS = [3, 7, 14, 30, 60, 90];

export class MilestoneService {
  private checkinService = new CheckinService();

  // Calculate current protocol streak
  async getProtocolStreak(): Promise<number> {
    const db = await getDatabase();
    const today = format(new Date(), 'yyyy-MM-dd');

    // Get all check-ins with session_completed, ordered by date desc
    const checkins = await db.getAllAsync<{ date: string; session_completed: number }>(
      `SELECT date, session_completed FROM daily_checkins
       WHERE session_completed = 1
       ORDER BY date DESC`
    );

    if (checkins.length === 0) return 0;

    let streak = 0;
    let expectedDate = new Date();

    for (const checkin of checkins) {
      const checkinDate = new Date(checkin.date);
      const daysDiff = differenceInDays(expectedDate, checkinDate);

      // Allow for today or yesterday (in case checking before midnight)
      if (daysDiff === 0 || daysDiff === 1) {
        streak++;
        expectedDate = subDays(checkinDate, 1);
      } else if (daysDiff > 1) {
        break;
      }
    }

    return streak;
  }

  // Get next milestone
  getNextMilestone(currentStreak: number): number | null {
    for (const threshold of MILESTONE_THRESHOLDS) {
      if (currentStreak < threshold) {
        return threshold;
      }
    }
    return null;
  }

  // Get best streak ever
  async getBestStreak(): Promise<number> {
    const db = await getDatabase();

    // Check milestones for highest recorded value
    const result = await db.getFirstAsync<{ max_value: number }>(
      'SELECT MAX(value) as max_value FROM milestones WHERE type = ?',
      ['protocol_streak']
    );

    // Also get current streak in case it's not yet recorded as a milestone
    const currentStreak = await this.getProtocolStreak();

    return Math.max(result?.max_value || 0, currentStreak);
  }

  // Check and record new milestones
  async checkAndRecordMilestones(): Promise<Milestone[]> {
    const db = await getDatabase();
    const streak = await this.getProtocolStreak();
    const newMilestones: Milestone[] = [];

    for (const threshold of MILESTONE_THRESHOLDS) {
      if (streak >= threshold) {
        // Check if already recorded
        const existing = await db.getFirstAsync<{ id: string }>(
          'SELECT id FROM milestones WHERE type = ? AND value = ?',
          ['protocol_streak', threshold]
        );

        if (!existing) {
          const id = generateId();
          const now = new Date().toISOString();

          await db.runAsync(
            'INSERT INTO milestones (id, type, value, achieved_at, created_at) VALUES (?, ?, ?, ?, ?)',
            [id, 'protocol_streak', threshold, now, now]
          );

          newMilestones.push({
            id,
            type: 'protocol_streak',
            value: threshold,
            achievedAt: now,
          });
        }
      }
    }

    return newMilestones;
  }

  // Get all achieved milestones
  async getAchievedMilestones(): Promise<Milestone[]> {
    const db = await getDatabase();

    const results = await db.getAllAsync<{
      id: string;
      type: string;
      value: number;
      achieved_at: string;
    }>(
      'SELECT * FROM milestones ORDER BY value DESC'
    );

    return results.map(r => ({
      id: r.id,
      type: r.type as 'protocol_streak' | 'checkin_streak',
      value: r.value,
      achievedAt: r.achieved_at,
    }));
  }

  // Generate weekly review
  async generateWeeklyReview(): Promise<WeeklyReview | null> {
    const db = await getDatabase();
    const now = new Date();
    const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const weekEnd = format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd');

    // Check if review already exists for this week
    const existing = await db.getFirstAsync<{
      id: string;
      week_start: string;
      week_end: string;
      insights_json: string;
      preferences_json: string;
      dismissed: number;
    }>(
      'SELECT * FROM weekly_reviews WHERE week_start = ?',
      [weekStart]
    );

    if (existing) {
      return {
        id: existing.id,
        weekStart: existing.week_start,
        weekEnd: existing.week_end,
        insights: JSON.parse(existing.insights_json),
        preferences: JSON.parse(existing.preferences_json),
        dismissed: existing.dismissed === 1,
      };
    }

    // Get check-ins for this week
    const checkins = await this.checkinService.getRecentCheckins(7);
    if (checkins.length < 3) return null; // Need at least 3 days of data

    // Generate insights
    const insights = this.generateInsights(checkins);
    if (insights.length === 0) return null;

    // Save to database
    const id = generateId();
    await db.runAsync(
      `INSERT INTO weekly_reviews (id, week_start, week_end, insights_json, preferences_json, dismissed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, weekStart, weekEnd, JSON.stringify(insights), '{}', 0, new Date().toISOString()]
    );

    return {
      id,
      weekStart,
      weekEnd,
      insights,
      preferences: {},
      dismissed: false,
    };
  }

  // Generate insights from check-in data
  private generateInsights(checkins: DailyCheckin[]): WeeklyInsight[] {
    const insights: WeeklyInsight[] = [];

    // Calculate averages
    const avgSleep = checkins.reduce((sum, c) => sum + c.sleepQuality, 0) / checkins.length;
    const avgEnergy = checkins.reduce((sum, c) => sum + c.energy, 0) / checkins.length;
    const avgDrive = checkins.reduce((sum, c) => sum + c.drive, 0) / checkins.length;

    // Find worst metric (biggest limiter)
    const metrics = [
      { name: 'Sleep', value: avgSleep },
      { name: 'Energy', value: avgEnergy },
      { name: 'Drive', value: avgDrive },
    ];
    const worst = metrics.reduce((min, m) => m.value < min.value ? m : min, metrics[0]);

    if (worst.value < 3) {
      insights.push({
        type: 'limiter',
        message: `${worst.name} was your biggest limiter this week`,
        metric: worst.name.toLowerCase(),
        suggestion: this.getSuggestionForMetric(worst.name.toLowerCase()),
      });
    }

    // Find best metric
    const best = metrics.reduce((max, m) => m.value > max.value ? m : max, metrics[0]);
    if (best.value > 3.5 && best.name !== worst.name) {
      insights.push({
        type: 'improver',
        message: `${best.name} was your strongest signal`,
        metric: best.name.toLowerCase(),
      });
    }

    // Check protocol completion pattern
    const completedDays = checkins.filter(c => c.sessionCompleted).length;
    const completionRate = completedDays / checkins.length;

    // Weekend vs weekday pattern
    const weekendCheckins = checkins.filter(c => {
      const day = new Date(c.date).getDay();
      return day === 0 || day === 6;
    });
    const weekdayCheckins = checkins.filter(c => {
      const day = new Date(c.date).getDay();
      return day !== 0 && day !== 6;
    });

    if (weekendCheckins.length > 0 && weekdayCheckins.length > 0) {
      const weekendCompletion = weekendCheckins.filter(c => c.sessionCompleted).length / weekendCheckins.length;
      const weekdayCompletion = weekdayCheckins.filter(c => c.sessionCompleted).length / weekdayCheckins.length;

      if (weekdayCompletion - weekendCompletion > 0.3) {
        insights.push({
          type: 'pattern',
          message: 'Consistency dropped on weekends',
          suggestion: 'Set a weekend-specific protocol time',
        });
      }
    }

    // Check if energy correlates with sleep
    if (checkins.length >= 3) {
      let sleepEnergyCorrelation = 0;
      for (let i = 1; i < checkins.length; i++) {
        if (checkins[i].sleepQuality >= 4 && checkins[i - 1].energy >= 4) {
          sleepEnergyCorrelation++;
        }
      }
      if (sleepEnergyCorrelation >= 2) {
        insights.push({
          type: 'pattern',
          message: 'Good sleep consistently boosted next-day energy',
        });
      }
    }

    return insights.slice(0, 3); // Max 3 insights
  }

  private getSuggestionForMetric(metric: string): string {
    switch (metric) {
      case 'sleep':
        return 'Try a consistent bedtime routine this week';
      case 'energy':
        return 'Focus on morning sunlight and hydration';
      case 'drive':
        return 'Prioritize protein intake and brief movement';
      default:
        return '';
    }
  }

  // Dismiss weekly review
  async dismissWeeklyReview(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE weekly_reviews SET dismissed = 1 WHERE id = ?',
      [id]
    );
  }

  // Save preference from weekly review
  async savePreference(key: string, value: string): Promise<void> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT OR REPLACE INTO user_preferences (id, key, value, updated_at)
       VALUES (?, ?, ?, ?)`,
      [id, key, value, now]
    );
  }

  // Get preference
  async getPreference(key: string): Promise<string | null> {
    const db = await getDatabase();
    const result = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM user_preferences WHERE key = ?',
      [key]
    );
    return result?.value || null;
  }
}
