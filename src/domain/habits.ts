// TESTOLITE Habit Engine - Deterministic habit recommendations
// Based on check-in patterns and protocol completion

import { DailyCheckin } from './types';

export interface Habit {
  id: string;
  title: string;
  whyItMatters: string;
  action: string;
  difficulty: 'easy' | 'medium';
  estMinutes: number;
  followupQuestion: string;
  category: 'sleep' | 'energy' | 'drive' | 'consistency' | 'recovery';
}

export interface HabitStatus {
  [habitId: string]: 'pending' | 'completed' | 'skipped' | 'snoozed';
}

export interface HabitRecommendation {
  id: string;
  date: string;
  habits: Habit[];
  status: HabitStatus;
  createdAt: string;
}

// Generate unique habit ID based on date and category
const generateHabitId = (date: string, category: string, index: number): string => {
  return `${date}-${category}-${index}`;
};

// Calculate average for a metric over checkins
const calculateAverage = (checkins: DailyCheckin[], metric: keyof DailyCheckin): number => {
  if (checkins.length === 0) return 0;
  const sum = checkins.reduce((acc, c) => acc + (c[metric] as number), 0);
  return sum / checkins.length;
};

// Count days without protocol
const countDaysWithoutProtocol = (checkins: DailyCheckin[]): number => {
  let count = 0;
  for (const checkin of checkins) {
    if (!checkin.sessionCompleted) {
      count++;
    } else {
      break; // Stop at first completed session (most recent first)
    }
  }
  return count;
};

// Check if there's a declining trend
const hasDeclineTrend = (checkins: DailyCheckin[], metric: keyof DailyCheckin): boolean => {
  if (checkins.length < 3) return false;
  const recent = checkins.slice(0, 3).map(c => c[metric] as number);
  return recent[0] < recent[1] && recent[1] < recent[2];
};

// Main habit generation function
export const generateHabits = (
  checkins: DailyCheckin[],
  protocolDoneToday: boolean,
  date: string
): Habit[] => {
  const habits: Habit[] = [];

  if (checkins.length === 0) {
    // First day - give starter habits
    habits.push({
      id: generateHabitId(date, 'consistency', 0),
      title: 'Foundation Check',
      whyItMatters: 'Starting with awareness builds momentum for lasting change.',
      action: 'Complete your first 12-minute protocol today at a fixed time.',
      difficulty: 'easy',
      estMinutes: 12,
      followupQuestion: 'Did you complete the protocol at your chosen time?',
      category: 'consistency',
    });
    return habits;
  }

  const avgSleep = calculateAverage(checkins, 'sleepQuality');
  const avgEnergy = calculateAverage(checkins, 'energy');
  const avgDrive = calculateAverage(checkins, 'drive');
  const daysWithoutProtocol = countDaysWithoutProtocol(checkins);

  // RULE 1: Low Sleep Pattern (avg <= 2.5)
  if (avgSleep <= 2.5) {
    habits.push({
      id: generateHabitId(date, 'sleep', 0),
      title: 'Sleep Guardrail',
      whyItMatters: 'Poor sleep tanks testosterone, energy, and recovery. This is your biggest lever.',
      action: 'No screens 45 min before bed + dim all lights after 9pm.',
      difficulty: 'medium',
      estMinutes: 5,
      followupQuestion: 'Did you start wind-down by 10:30pm?',
      category: 'sleep',
    });
  }

  // RULE 2: Low Energy Pattern (avg <= 2.5)
  if (avgEnergy <= 2.5) {
    habits.push({
      id: generateHabitId(date, 'energy', 0),
      title: 'Morning Light + Walk',
      whyItMatters: 'Morning sunlight resets cortisol and sets your energy baseline for the day.',
      action: '10-minute walk outside within 60 minutes of waking. No sunglasses.',
      difficulty: 'easy',
      estMinutes: 10,
      followupQuestion: 'Did you get morning sunlight within an hour of waking?',
      category: 'energy',
    });
  }

  // RULE 3: Low Drive Pattern (avg <= 2.5)
  if (avgDrive <= 2.5) {
    habits.push({
      id: generateHabitId(date, 'drive', 0),
      title: 'Protein + Movement Primer',
      whyItMatters: 'Protein and brief movement signal your body to produce more testosterone.',
      action: '30g protein before noon + 5-minute warm-up set (pushups, squats, or walk).',
      difficulty: 'easy',
      estMinutes: 10,
      followupQuestion: 'Did you hit 30g protein by noon and move for 5 min?',
      category: 'drive',
    });
  }

  // RULE 4: No protocol for 2+ days
  if (daysWithoutProtocol >= 2 && !protocolDoneToday) {
    habits.push({
      id: generateHabitId(date, 'consistency', 1),
      title: 'Consistency Lock',
      whyItMatters: 'Consistency beats intensity. A fixed time removes decision fatigue.',
      action: 'Set a non-negotiable daily time for your 12-min protocol. Block it on calendar.',
      difficulty: 'easy',
      estMinutes: 2,
      followupQuestion: 'Did you set and block a fixed protocol time?',
      category: 'consistency',
    });
  }

  // RULE 5: Protocol not done today - gentle reminder
  if (!protocolDoneToday && daysWithoutProtocol < 2) {
    habits.push({
      id: generateHabitId(date, 'consistency', 2),
      title: 'Protocol Today',
      whyItMatters: 'Your streak is at stake. Keep the chain unbroken.',
      action: 'Complete your 12-minute protocol before end of day.',
      difficulty: 'easy',
      estMinutes: 12,
      followupQuestion: 'Did you complete your protocol today?',
      category: 'consistency',
    });
  }

  // RULE 6: Declining energy trend
  if (hasDeclineTrend(checkins, 'energy') && avgEnergy > 2.5) {
    habits.push({
      id: generateHabitId(date, 'recovery', 0),
      title: 'Recovery Day Focus',
      whyItMatters: 'Your energy is trending down. Active recovery prevents burnout.',
      action: 'Take a 20-min nap OR do 10 min of stretching/mobility today.',
      difficulty: 'easy',
      estMinutes: 15,
      followupQuestion: 'Did you take recovery time today?',
      category: 'recovery',
    });
  }

  // RULE 7: Good sleep but low energy - hydration/nutrition gap
  if (avgSleep >= 3.5 && avgEnergy <= 2.5) {
    habits.push({
      id: generateHabitId(date, 'energy', 1),
      title: 'Hydration Baseline',
      whyItMatters: 'Good sleep but low energy often means dehydration or nutrition gap.',
      action: 'Drink 16oz water within 30 min of waking. Track water intake today.',
      difficulty: 'easy',
      estMinutes: 1,
      followupQuestion: 'Did you drink water immediately upon waking?',
      category: 'energy',
    });
  }

  // Limit to 3 habits max
  return habits.slice(0, 3);
};

// Get the primary follow-up question for tonight check-in
export const getTonightFollowup = (habits: Habit[]): string | null => {
  if (habits.length === 0) return null;
  // Return the first habit's follow-up question
  return habits[0].followupQuestion;
};

// Calculate habit completion rate
export const calculateHabitCompletionRate = (
  recommendations: HabitRecommendation[]
): number => {
  if (recommendations.length === 0) return 0;

  let completed = 0;
  let total = 0;

  for (const rec of recommendations) {
    for (const habit of rec.habits) {
      total++;
      if (rec.status[habit.id] === 'completed') {
        completed++;
      }
    }
  }

  return total > 0 ? completed / total : 0;
};
