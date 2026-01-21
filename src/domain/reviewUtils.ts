// Review utilities for generating data-driven weekly insights
import { DailyCheckin, Score } from './types';
import { parseISO, format } from 'date-fns';

// Enhanced Review Model with all computed insights
export interface ReviewModel {
  // Core summary
  headline: string;
  summary: string;
  confidenceScore: number; // 0-100 based on data completeness

  // Computed averages
  averages: {
    energy: number;
    drive: number;
    mood: number;
    motivation: number;
    sleepQuality: number;
    sleepHours: number | null;
  };

  // Trend direction (first half vs second half)
  trends: {
    energy: 'up' | 'down' | 'stable';
    drive: 'up' | 'down' | 'stable';
    mood: 'up' | 'down' | 'stable';
    overall: 'improving' | 'declining' | 'steady';
  };

  // Variability (max - min)
  variability: {
    energy: number;
    drive: number;
    mood: number;
    isVolatile: boolean;
  };

  // Best/worst days
  bestDay: { date: string; dayName: string; score: number; metrics: string } | null;
  worstDay: { date: string; dayName: string; score: number; metrics: string } | null;

  // Weekend vs weekday
  weekdayVsWeekend: {
    weekdayAvg: number;
    weekendAvg: number;
    weekendDrop: boolean;
    weekendProtocolRate: number;
    weekdayProtocolRate: number;
  };

  // Consistency
  consistency: {
    protocolCompletionRate: number;
    checkinRate: number; // days with data / total days
    consecutiveDays: number;
  };

  // Insight bullets
  strengths: string[];
  risks: string[];
  patterns: string[];

  // Primary recommendation
  biggestLever: {
    title: string;
    reason: string;
  };

  // Action plan
  next7DaysPlan: Array<{
    title: string;
    reason: string;
    difficulty: 'easy' | 'medium' | 'hard';
    estimatedTime: string;
  }>;
}

// Day names for display
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Calculate composite score for a checkin (weighted average)
 */
const getCompositeScore = (c: DailyCheckin): number => {
  // Weight: energy 30%, drive 25%, mood 25%, motivation 20%
  return (c.energy * 0.30) + (c.drive * 0.25) + (c.mood * 0.25) + (c.motivation * 0.20);
};

/**
 * Calculate trend direction comparing first half to second half
 */
const calculateTrend = (values: number[]): 'up' | 'down' | 'stable' => {
  if (values.length < 2) return 'stable';

  const mid = Math.floor(values.length / 2);
  const firstHalf = values.slice(0, mid);
  const secondHalf = values.slice(mid);

  const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;

  const diff = secondAvg - firstAvg;
  if (diff > 0.3) return 'up';
  if (diff < -0.3) return 'down';
  return 'stable';
};

/**
 * Generate a dynamic headline based on the data
 */
const generateHeadline = (
  avgScore: number,
  trend: 'improving' | 'declining' | 'steady',
  protocolRate: number,
  isVolatile: boolean
): string => {
  // High performance
  if (avgScore >= 4) {
    if (trend === 'improving') return 'Peak performance week with upward momentum.';
    if (protocolRate >= 0.85) return 'Excellent week - your consistency is paying off.';
    return 'Strong performance across the board.';
  }

  // Good performance
  if (avgScore >= 3.5) {
    if (trend === 'improving') return 'Solid week with positive trajectory.';
    if (trend === 'declining') return 'Good start but momentum slowed mid-week.';
    if (isVolatile) return 'Decent averages but day-to-day swings detected.';
    return 'Steady performance - room to push higher.';
  }

  // Moderate performance
  if (avgScore >= 3) {
    if (trend === 'improving') return 'Rough start but you finished strong.';
    if (trend === 'declining') return 'Started well but lost steam late.';
    if (protocolRate < 0.5) return 'Missed protocols may be limiting your potential.';
    return 'Mixed results - targeted adjustments needed.';
  }

  // Below average
  if (trend === 'improving') return 'Challenging week but signs of recovery emerging.';
  if (protocolRate < 0.3) return 'Protocol gaps are compounding - time to reset.';
  return 'Recovery week - focus on fundamentals.';
};

/**
 * Generate summary with specific numbers
 */
const generateSummary = (
  checkins: DailyCheckin[],
  totalDays: number,
  averages: ReviewModel['averages'],
  protocolRate: number,
  bestDay: ReviewModel['bestDay'],
  worstDay: ReviewModel['worstDay']
): string => {
  const parts: string[] = [];

  // Data coverage
  const coverage = Math.round((checkins.length / totalDays) * 100);
  parts.push(`You logged ${checkins.length} of ${totalDays} days (${coverage}% coverage).`);

  // Protocol and averages
  const protocolDays = checkins.filter(c => c.sessionCompleted).length;
  parts.push(`Protocol completed ${protocolDays}/${checkins.length} days (${Math.round(protocolRate * 100)}%). Average energy ${averages.energy.toFixed(1)}, drive ${averages.drive.toFixed(1)}, mood ${averages.mood.toFixed(1)}.`);

  // Best/worst contrast if significant
  if (bestDay && worstDay && bestDay.score - worstDay.score > 1) {
    parts.push(`${bestDay.dayName} was your peak (${bestDay.score.toFixed(1)}), ${worstDay.dayName} your low (${worstDay.score.toFixed(1)}).`);
  }

  return parts.join(' ');
};

/**
 * Generate strength insights based on data
 */
const generateStrengths = (
  averages: ReviewModel['averages'],
  trends: ReviewModel['trends'],
  consistency: ReviewModel['consistency'],
  weekdayVsWeekend: ReviewModel['weekdayVsWeekend']
): string[] => {
  const strengths: string[] = [];

  if (averages.energy >= 4) {
    strengths.push(`High energy (${averages.energy.toFixed(1)} avg) - your foundation is solid`);
  } else if (averages.energy >= 3.5) {
    strengths.push(`Good energy levels (${averages.energy.toFixed(1)} avg) supporting daily performance`);
  }

  if (averages.drive >= 4) {
    strengths.push(`Strong drive (${averages.drive.toFixed(1)} avg) - motivation is locked in`);
  } else if (averages.drive >= 3.5) {
    strengths.push(`Drive holding steady (${averages.drive.toFixed(1)} avg)`);
  }

  if (averages.sleepQuality >= 4) {
    strengths.push(`Quality sleep (${averages.sleepQuality.toFixed(1)} avg) fueling your recovery`);
  }

  if (consistency.protocolCompletionRate >= 0.85) {
    strengths.push(`Exceptional protocol consistency (${Math.round(consistency.protocolCompletionRate * 100)}%)`);
  } else if (consistency.protocolCompletionRate >= 0.7) {
    strengths.push(`Solid protocol adherence (${Math.round(consistency.protocolCompletionRate * 100)}%)`);
  }

  if (trends.overall === 'improving') {
    strengths.push('Positive momentum - second half outperformed first half');
  }

  if (!weekdayVsWeekend.weekendDrop && weekdayVsWeekend.weekendProtocolRate >= 0.7) {
    strengths.push('Weekend consistency maintained - no drop-off detected');
  }

  if (consistency.consecutiveDays >= 5) {
    strengths.push(`${consistency.consecutiveDays}-day check-in streak shows commitment`);
  }

  // Fallback
  if (strengths.length === 0) {
    strengths.push('You showed up and tracked - that\'s the foundation');
  }

  return strengths.slice(0, 4);
};

/**
 * Generate risk insights based on data
 */
const generateRisks = (
  averages: ReviewModel['averages'],
  trends: ReviewModel['trends'],
  variability: ReviewModel['variability'],
  consistency: ReviewModel['consistency'],
  weekdayVsWeekend: ReviewModel['weekdayVsWeekend']
): string[] => {
  const risks: string[] = [];

  if (averages.sleepQuality < 3) {
    risks.push(`Sleep quality deficit (${averages.sleepQuality.toFixed(1)} avg) limiting recovery`);
  }

  if (averages.energy < 3) {
    risks.push(`Low energy (${averages.energy.toFixed(1)} avg) signals possible recovery debt`);
  }

  if (averages.drive < 3 && averages.motivation < 3) {
    risks.push(`Drive and motivation both low - consider environment reset`);
  } else if (averages.drive < 3) {
    risks.push(`Drive dipping (${averages.drive.toFixed(1)} avg) - momentum at risk`);
  }

  if (variability.isVolatile) {
    risks.push(`High day-to-day variance (${variability.energy.toFixed(1)} energy swing) - stability needed`);
  }

  if (weekdayVsWeekend.weekendDrop) {
    const dropPct = Math.round((1 - weekdayVsWeekend.weekendAvg / weekdayVsWeekend.weekdayAvg) * 100);
    risks.push(`Weekend drop-off (${dropPct}% lower) breaking weekly momentum`);
  }

  if (consistency.protocolCompletionRate < 0.5) {
    risks.push(`Protocol gaps (${Math.round(consistency.protocolCompletionRate * 100)}%) compounding`);
  }

  if (trends.overall === 'declining') {
    risks.push('Declining trajectory in second half - intervene early');
  }

  // Fallback
  if (risks.length === 0) {
    risks.push('No major red flags - maintain current trajectory');
  }

  return risks.slice(0, 3);
};

/**
 * Generate pattern insights
 */
const generatePatterns = (
  checkins: DailyCheckin[],
  bestDay: ReviewModel['bestDay'],
  worstDay: ReviewModel['worstDay'],
  weekdayVsWeekend: ReviewModel['weekdayVsWeekend']
): string[] => {
  const patterns: string[] = [];

  // Sort by date for sequential analysis
  const sorted = [...checkins].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Sleep -> Energy correlation
  let sleepEnergyCorr = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i - 1].sleepQuality >= 4 && sorted[i].energy >= 4) sleepEnergyCorr++;
  }
  if (sleepEnergyCorr >= 2 || (sorted.length >= 3 && sleepEnergyCorr >= sorted.length * 0.4)) {
    patterns.push('Good sleep consistently leads to higher next-day energy');
  }

  // Protocol -> Drive correlation
  let protocolDriveCorr = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i - 1].sessionCompleted && sorted[i].drive >= 4) protocolDriveCorr++;
  }
  if (protocolDriveCorr >= 2 || (sorted.length >= 3 && protocolDriveCorr >= sorted.length * 0.4)) {
    patterns.push('Protocol completion boosts next-day drive');
  }

  // Best day pattern
  if (bestDay) {
    const bestCheckin = checkins.find(c => c.date === bestDay.date);
    if (bestCheckin) {
      if (bestCheckin.sessionCompleted && bestCheckin.sleepQuality >= 4) {
        patterns.push(`Peak day (${bestDay.dayName}) had both good sleep AND protocol done`);
      } else if (bestCheckin.sleepQuality >= 4) {
        patterns.push(`Your best day (${bestDay.dayName}) followed quality sleep`);
      }
    }
  }

  // Weekend pattern
  if (weekdayVsWeekend.weekendDrop) {
    patterns.push('Weekends show lower scores - schedule may need protection');
  } else if (weekdayVsWeekend.weekendAvg > weekdayVsWeekend.weekdayAvg) {
    patterns.push('Weekend metrics actually higher - weekday routines may be draining');
  }

  // Mood follows energy
  let moodEnergyMatch = 0;
  for (const c of sorted) {
    if ((c.energy >= 4 && c.mood >= 4) || (c.energy < 3 && c.mood < 3)) moodEnergyMatch++;
  }
  if (moodEnergyMatch >= sorted.length * 0.6) {
    patterns.push('Mood tracks closely with energy - physical state drives mental state');
  }

  return patterns.slice(0, 4);
};

/**
 * Determine the biggest lever for improvement
 */
const determineBiggestLever = (
  averages: ReviewModel['averages'],
  consistency: ReviewModel['consistency'],
  weekdayVsWeekend: ReviewModel['weekdayVsWeekend'],
  variability: ReviewModel['variability']
): ReviewModel['biggestLever'] => {
  // Priority 1: Sleep if really low
  if (averages.sleepQuality < 2.5) {
    return {
      title: 'Fix sleep immediately',
      reason: `At ${averages.sleepQuality.toFixed(1)} avg sleep quality, nothing else will work. Set a hard cutoff 8 hours before wake time.`
    };
  }

  // Priority 2: Protocol if very inconsistent
  if (consistency.protocolCompletionRate < 0.4) {
    return {
      title: 'Lock in your daily protocol',
      reason: `Only ${Math.round(consistency.protocolCompletionRate * 100)}% completion is breaking momentum. Pick ONE non-negotiable time daily.`
    };
  }

  // Priority 3: Weekend drop
  if (weekdayVsWeekend.weekendDrop && weekdayVsWeekend.weekendProtocolRate < 0.5) {
    return {
      title: 'Protect your weekends',
      reason: `Weekend protocol rate (${Math.round(weekdayVsWeekend.weekendProtocolRate * 100)}%) is sabotaging weekly gains. Schedule specific Sat/Sun times now.`
    };
  }

  // Priority 4: Sleep improvement
  if (averages.sleepQuality < 3.5) {
    return {
      title: 'Prioritize sleep quality',
      reason: `At ${averages.sleepQuality.toFixed(1)} avg, improving sleep will lift all other metrics. No screens 1 hour before bed.`
    };
  }

  // Priority 5: Volatility
  if (variability.isVolatile) {
    return {
      title: 'Stabilize your routine',
      reason: `${variability.energy.toFixed(1)}-point energy swings suggest inconsistent habits. Same wake time daily will smooth the curve.`
    };
  }

  // Priority 6: Energy boost
  if (averages.energy < 3.5) {
    return {
      title: 'Focus on energy recovery',
      reason: `Energy at ${averages.energy.toFixed(1)} is holding you back. Morning sunlight + hydration within 30 min of waking.`
    };
  }

  // Priority 7: Drive/motivation
  if (averages.drive < 3.5) {
    return {
      title: 'Rebuild momentum with small wins',
      reason: `Drive at ${averages.drive.toFixed(1)} needs a spark. Start each day with ONE small win before checking messages.`
    };
  }

  // Default: maintain
  return {
    title: 'Maintain and incrementally push',
    reason: 'Your systems are working. Pick one metric to push 0.5 points higher this week.'
  };
};

/**
 * Generate the 7-day action plan
 */
const generateNext7DaysPlan = (
  averages: ReviewModel['averages'],
  consistency: ReviewModel['consistency'],
  weekdayVsWeekend: ReviewModel['weekdayVsWeekend'],
  variability: ReviewModel['variability']
): ReviewModel['next7DaysPlan'] => {
  const plan: ReviewModel['next7DaysPlan'] = [];

  // Always include daily check-in
  plan.push({
    title: 'Check in every day',
    reason: 'Data drives insights - missing days blind-spot your progress',
    difficulty: 'easy',
    estimatedTime: '2 min/day'
  });

  // Sleep-related if needed
  if (averages.sleepQuality < 3.5) {
    plan.push({
      title: 'Set a consistent bedtime',
      reason: `Sleep quality at ${averages.sleepQuality.toFixed(1)} is capping your ceiling`,
      difficulty: 'medium',
      estimatedTime: '5 min to set alarm'
    });
  }

  // Protocol consistency
  if (consistency.protocolCompletionRate < 0.7) {
    plan.push({
      title: 'Complete protocol 5+ days',
      reason: `Current ${Math.round(consistency.protocolCompletionRate * 100)}% needs to hit 70%+ for compound effect`,
      difficulty: 'medium',
      estimatedTime: '15-30 min/day'
    });
  }

  // Weekend protection
  if (weekdayVsWeekend.weekendDrop) {
    plan.push({
      title: 'Schedule weekend protocol times',
      reason: 'Weekend drop-off is undoing weekday gains',
      difficulty: 'easy',
      estimatedTime: '5 min to calendar block'
    });
  }

  // Energy boost
  if (averages.energy < 3.5) {
    plan.push({
      title: 'Morning sunlight within 30 min of waking',
      reason: 'Anchors circadian rhythm and boosts natural energy',
      difficulty: 'easy',
      estimatedTime: '10 min/day'
    });
  }

  // Stability
  if (variability.isVolatile) {
    plan.push({
      title: 'Same wake time all 7 days',
      reason: 'Reduces energy swings and builds consistent baseline',
      difficulty: 'hard',
      estimatedTime: '0 min (habit change)'
    });
  }

  // High performers - push harder
  if (averages.energy >= 4 && averages.drive >= 4) {
    plan.push({
      title: 'Add one new challenge or stretch goal',
      reason: 'You\'re performing well - growth happens at the edge',
      difficulty: 'hard',
      estimatedTime: 'varies'
    });
  }

  // Review commitment
  plan.push({
    title: 'Review progress mid-week',
    reason: 'Catch dips early before they compound',
    difficulty: 'easy',
    estimatedTime: '5 min'
  });

  return plan.slice(0, 5);
};

/**
 * Main function to build the complete weekly review
 */
export const buildWeeklyReview = (
  checkins: DailyCheckin[],
  rangeLabel: string,
  totalDays: number = 7
): ReviewModel => {
  // Sort checkins by date
  const sorted = [...checkins].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Calculate confidence score (0-100)
  const confidenceScore = Math.round((checkins.length / totalDays) * 100);

  // Calculate averages
  const avgEnergy = checkins.length > 0
    ? checkins.reduce((s, c) => s + c.energy, 0) / checkins.length : 0;
  const avgDrive = checkins.length > 0
    ? checkins.reduce((s, c) => s + c.drive, 0) / checkins.length : 0;
  const avgMood = checkins.length > 0
    ? checkins.reduce((s, c) => s + c.mood, 0) / checkins.length : 0;
  const avgMotivation = checkins.length > 0
    ? checkins.reduce((s, c) => s + c.motivation, 0) / checkins.length : 0;
  const avgSleepQuality = checkins.length > 0
    ? checkins.reduce((s, c) => s + c.sleepQuality, 0) / checkins.length : 0;

  const sleepHoursCheckins = checkins.filter(c => c.sleepHours !== undefined);
  const avgSleepHours = sleepHoursCheckins.length > 0
    ? sleepHoursCheckins.reduce((s, c) => s + (c.sleepHours || 0), 0) / sleepHoursCheckins.length
    : null;

  const averages = {
    energy: avgEnergy,
    drive: avgDrive,
    mood: avgMood,
    motivation: avgMotivation,
    sleepQuality: avgSleepQuality,
    sleepHours: avgSleepHours
  };

  // Calculate trends
  const energyTrend = calculateTrend(sorted.map(c => c.energy));
  const driveTrend = calculateTrend(sorted.map(c => c.drive));
  const moodTrend = calculateTrend(sorted.map(c => c.mood));

  // Overall trend based on composite scores
  const compositeScores = sorted.map(getCompositeScore);
  const overallTrendDir = calculateTrend(compositeScores);
  const overallTrend: 'improving' | 'declining' | 'steady' =
    overallTrendDir === 'up' ? 'improving' :
    overallTrendDir === 'down' ? 'declining' : 'steady';

  const trends = {
    energy: energyTrend,
    drive: driveTrend,
    mood: moodTrend,
    overall: overallTrend
  };

  // Calculate variability
  const energyValues = checkins.map(c => c.energy);
  const driveValues = checkins.map(c => c.drive);
  const moodValues = checkins.map(c => c.mood);

  const energyVar = energyValues.length > 0 ? Math.max(...energyValues) - Math.min(...energyValues) : 0;
  const driveVar = driveValues.length > 0 ? Math.max(...driveValues) - Math.min(...driveValues) : 0;
  const moodVar = moodValues.length > 0 ? Math.max(...moodValues) - Math.min(...moodValues) : 0;

  const variability = {
    energy: energyVar,
    drive: driveVar,
    mood: moodVar,
    isVolatile: energyVar >= 3 || driveVar >= 3 || moodVar >= 3
  };

  // Find best/worst days
  const withScores = checkins.map(c => ({
    ...c,
    compositeScore: getCompositeScore(c)
  }));
  const sortedByScore = [...withScores].sort((a, b) => b.compositeScore - a.compositeScore);

  const best = sortedByScore[0];
  const worst = sortedByScore[sortedByScore.length - 1];

  const bestDay = best ? {
    date: best.date,
    dayName: DAY_NAMES[parseISO(best.date).getDay()],
    score: best.compositeScore,
    metrics: `E:${best.energy} D:${best.drive} M:${best.mood}`
  } : null;

  const worstDay = worst && checkins.length > 1 ? {
    date: worst.date,
    dayName: DAY_NAMES[parseISO(worst.date).getDay()],
    score: worst.compositeScore,
    metrics: `E:${worst.energy} D:${worst.drive} M:${worst.mood}`
  } : null;

  // Weekend vs weekday analysis
  const weekendCheckins = checkins.filter(c => {
    const day = parseISO(c.date).getDay();
    return day === 0 || day === 6;
  });
  const weekdayCheckins = checkins.filter(c => {
    const day = parseISO(c.date).getDay();
    return day !== 0 && day !== 6;
  });

  const weekdayAvg = weekdayCheckins.length > 0
    ? weekdayCheckins.reduce((s, c) => s + getCompositeScore(c), 0) / weekdayCheckins.length : 0;
  const weekendAvg = weekendCheckins.length > 0
    ? weekendCheckins.reduce((s, c) => s + getCompositeScore(c), 0) / weekendCheckins.length : 0;

  const weekendProtocolRate = weekendCheckins.length > 0
    ? weekendCheckins.filter(c => c.sessionCompleted).length / weekendCheckins.length : 1;
  const weekdayProtocolRate = weekdayCheckins.length > 0
    ? weekdayCheckins.filter(c => c.sessionCompleted).length / weekdayCheckins.length : 1;

  const weekendDrop = weekdayCheckins.length > 0 && weekendCheckins.length > 0
    ? weekdayAvg - weekendAvg > 0.4 : false;

  const weekdayVsWeekend = {
    weekdayAvg,
    weekendAvg,
    weekendDrop,
    weekendProtocolRate,
    weekdayProtocolRate
  };

  // Consistency metrics
  const protocolCompletionRate = checkins.length > 0
    ? checkins.filter(c => c.sessionCompleted).length / checkins.length : 0;
  const checkinRate = checkins.length / totalDays;

  // Count consecutive days
  let consecutiveDays = 0;
  if (sorted.length > 0) {
    consecutiveDays = 1;
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1].date);
      const curr = new Date(sorted[i].date);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        consecutiveDays++;
      } else {
        break;
      }
    }
  }

  const consistency = {
    protocolCompletionRate,
    checkinRate,
    consecutiveDays
  };

  // Generate headline
  const avgComposite = checkins.length > 0
    ? checkins.reduce((s, c) => s + getCompositeScore(c), 0) / checkins.length : 0;
  const headline = generateHeadline(avgComposite, overallTrend, protocolCompletionRate, variability.isVolatile);

  // Generate summary
  const summary = generateSummary(checkins, totalDays, averages, protocolCompletionRate, bestDay, worstDay);

  // Generate insights
  const strengths = generateStrengths(averages, trends, consistency, weekdayVsWeekend);
  const risks = generateRisks(averages, trends, variability, consistency, weekdayVsWeekend);
  const patterns = generatePatterns(checkins, bestDay, worstDay, weekdayVsWeekend);

  // Biggest lever
  const biggestLever = determineBiggestLever(averages, consistency, weekdayVsWeekend, variability);

  // Action plan
  const next7DaysPlan = generateNext7DaysPlan(averages, consistency, weekdayVsWeekend, variability);

  return {
    headline,
    summary,
    confidenceScore,
    averages,
    trends,
    variability,
    bestDay,
    worstDay,
    weekdayVsWeekend,
    consistency,
    strengths,
    risks,
    patterns,
    biggestLever,
    next7DaysPlan
  };
};
