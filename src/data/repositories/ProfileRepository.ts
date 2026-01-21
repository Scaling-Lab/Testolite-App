import { getDatabase, generateId } from '../sqlite-database';
import { Profile as ProfileDomain, GoalType } from '../../domain/types';

export class ProfileRepository {
  async getProfile(): Promise<ProfileDomain | null> {
    const db = await getDatabase();
    const result = await db.getFirstAsync<{
      id: string;
      timezone: string;
      goal_primary: string;
      reminders_enabled: number;
      created_at: string;
    }>('SELECT * FROM profiles LIMIT 1');

    if (!result) return null;

    return {
      id: result.id,
      createdAt: new Date(result.created_at),
      timezone: result.timezone,
      goalPrimary: result.goal_primary as GoalType,
      remindersEnabled: result.reminders_enabled === 1,
    };
  }

  async createProfile(data: {
    timezone: string;
    goalPrimary: GoalType;
    remindersEnabled: boolean;
  }): Promise<ProfileDomain> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO profiles (id, timezone, goal_primary, reminders_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, data.timezone, data.goalPrimary, data.remindersEnabled ? 1 : 0, now, now]
    );

    return {
      id,
      createdAt: new Date(now),
      timezone: data.timezone,
      goalPrimary: data.goalPrimary,
      remindersEnabled: data.remindersEnabled,
    };
  }

  async updateProfile(updates: Partial<{
    timezone: string;
    goalPrimary: GoalType;
    remindersEnabled: boolean;
  }>): Promise<ProfileDomain> {
    const db = await getDatabase();
    const existing = await this.getProfile();

    if (!existing) {
      throw new Error('No profile found to update');
    }

    const now = new Date().toISOString();
    const setClauses: string[] = ['updated_at = ?', 'dirty = 1'];
    const values: any[] = [now];

    if (updates.timezone !== undefined) {
      setClauses.push('timezone = ?');
      values.push(updates.timezone);
    }
    if (updates.goalPrimary !== undefined) {
      setClauses.push('goal_primary = ?');
      values.push(updates.goalPrimary);
    }
    if (updates.remindersEnabled !== undefined) {
      setClauses.push('reminders_enabled = ?');
      values.push(updates.remindersEnabled ? 1 : 0);
    }

    values.push(existing.id);

    await db.runAsync(
      `UPDATE profiles SET ${setClauses.join(', ')} WHERE id = ?`,
      values
    );

    return {
      ...existing,
      ...updates,
    };
  }
}
