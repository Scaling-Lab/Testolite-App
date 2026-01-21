// Domain types for Testolite Performance Tracker

export type GoalType = 'energy' | 'drive' | 'body' | 'confidence' | 'performance';

export type Score = 1 | 2 | 3 | 4 | 5;

export type SystemStatus = 'ON' | 'WARMING' | 'OFFLINE';

export type RecommendationType = 'sleep' | 'consistency' | 'recovery' | 'maintain';

export type RecommendationStatus = 'new' | 'accepted' | 'dismissed';

export interface Profile {
  id: string;
  createdAt: Date;
  timezone: string;
  goalPrimary: GoalType;
  remindersEnabled: boolean;
}

export interface DailyCheckin {
  id: string;
  date: string; // YYYY-MM-DD format
  energy: Score;
  drive: Score;
  mood: Score;
  motivation: Score; // NEW: separate from drive
  sleepQuality: Score;
  sleepHours?: number; // 0-12 in 0.5 increments
  sessionCompleted: boolean;
  note?: string;
  createdAt: Date;
}

// Habit log for tracking daily habit completions
export interface HabitLog {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD format
  status: 'done' | 'skip';
  createdAt: Date;
}

// Day status for calendar dots
export interface DayStatus {
  hasCheckin: boolean;
  hasProtocol: boolean;
}

// User profile for personalization
export interface UserProfile {
  id: string;
  name: string;
  ageRange: '20-29' | '30-39' | '40-49' | '50+';
  primaryGoal: 'energy' | 'drive' | 'sleep' | 'consistency';
  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  id: string;
  startedAt: Date;
  durationSeconds: number;
  completed: boolean;
}

export interface Recommendation {
  id: string;
  date: string; // YYYY-MM-DD format
  type: RecommendationType;
  title: string;
  body: string;
  status: RecommendationStatus;
  createdAt: Date;
}

export interface TrendData {
  date: string;
  value: number;
}

export interface WeeklySummary {
  bestDay: string;
  worstDay: string;
  consistency: number; // 0-7
  averageEnergy: number;
  averageDrive: number;
}
