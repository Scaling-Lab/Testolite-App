import { DailyCheckin, Recommendation, RecommendationType } from './types';
import { formatDate } from './validation';

interface RecommendationRule {
  type: RecommendationType;
  title: string;
  body: string;
  condition: (checkins: DailyCheckin[]) => boolean;
}

const RECOMMENDATION_RULES: RecommendationRule[] = [
  {
    type: 'sleep',
    title: 'Sleep Lever',
    body: 'Your sleep quality has been low. Prioritize 8 hours and optimize your environment for recovery.',
    condition: (checkins: DailyCheckin[]) => {
      const last3 = checkins.slice(0, 3);
      const lowSleepCount = last3.filter(c => c.sleepQuality <= 2).length;
      return lowSleepCount >= 2;
    }
  },
  {
    type: 'consistency',
    title: 'Consistency Lever',
    body: 'No protocol completion detected recently. Execute the 12-minute session to maintain system calibration.',
    condition: (checkins: DailyCheckin[]) => {
      const last2 = checkins.slice(0, 2);
      const noSessionCount = last2.filter(c => !c.sessionCompleted).length;
      return noSessionCount === 2;
    }
  },
  {
    type: 'recovery',
    title: 'Recovery Lever',
    body: 'Energy and mood signals indicate fatigue. Consider active recovery, reduce intensity, or take a rest day.',
    condition: (checkins: DailyCheckin[]) => {
      const last3 = checkins.slice(0, 3);
      const lowEnergyMoodCount = last3.filter(
        c => c.energy <= 2 && c.mood <= 2
      ).length;
      return lowEnergyMoodCount >= 2;
    }
  },
  {
    type: 'maintain',
    title: 'Maintain Protocol',
    body: 'System performing well. Stay consistent with your protocol and continue tracking daily metrics.',
    condition: () => true // Default fallback
  }
];

export const generateRecommendation = (
  recentCheckins: DailyCheckin[]
): Omit<Recommendation, 'id' | 'createdAt' | 'status'> => {
  const today = formatDate(new Date());

  // Sort checkins by date descending (most recent first)
  const sortedCheckins = [...recentCheckins].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // Find first matching rule
  for (const rule of RECOMMENDATION_RULES) {
    if (rule.condition(sortedCheckins)) {
      return {
        date: today,
        type: rule.type,
        title: rule.title,
        body: rule.body
      };
    }
  }

  // Fallback (should never reach here due to 'maintain' rule)
  return {
    date: today,
    type: 'maintain',
    title: 'Maintain Protocol',
    body: 'Stay consistent with your protocol and continue tracking.',
  };
};
