import { DailyCheckin, TrendData, WeeklySummary } from './types';
import { subDays, format } from 'date-fns';
import { formatDate } from './validation';

export const generateTrendData = (
  checkins: DailyCheckin[],
  field: keyof Pick<DailyCheckin, 'energy' | 'drive' | 'mood' | 'sleepQuality'>,
  days: number
): TrendData[] => {
  const endDate = new Date();
  const startDate = subDays(endDate, days - 1);

  const dateMap = new Map<string, number>();
  checkins.forEach(c => {
    const checkInDate = new Date(c.date);
    if (checkInDate >= startDate && checkInDate <= endDate) {
      dateMap.set(c.date, c[field]);
    }
  });

  const trend: TrendData[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = formatDate(subDays(endDate, i));
    trend.push({
      date,
      value: dateMap.get(date) || 0
    });
  }

  return trend;
};

export const calculateWeeklySummary = (
  checkins: DailyCheckin[]
): WeeklySummary => {
  const last7Days = Array.from({ length: 7 }, (_, i) =>
    formatDate(subDays(new Date(), i))
  );

  const weekCheckins = checkins.filter(c => last7Days.includes(c.date));

  if (weekCheckins.length === 0) {
    return {
      bestDay: 'N/A',
      worstDay: 'N/A',
      consistency: 0,
      averageEnergy: 0,
      averageDrive: 0
    };
  }

  let bestDay = weekCheckins[0];
  let worstDay = weekCheckins[0];
  let totalEnergy = 0;
  let totalDrive = 0;

  weekCheckins.forEach(c => {
    const avgScore = (c.energy + c.drive) / 2;
    const bestAvg = (bestDay.energy + bestDay.drive) / 2;
    const worstAvg = (worstDay.energy + worstDay.drive) / 2;

    if (avgScore > bestAvg) bestDay = c;
    if (avgScore < worstAvg) worstDay = c;

    totalEnergy += c.energy;
    totalDrive += c.drive;
  });

  return {
    bestDay: format(new Date(bestDay.date), 'EEE, MMM d'),
    worstDay: format(new Date(worstDay.date), 'EEE, MMM d'),
    consistency: weekCheckins.length,
    averageEnergy: totalEnergy / weekCheckins.length,
    averageDrive: totalDrive / weekCheckins.length
  };
};

export const calculateCorrelation = (
  checkins: DailyCheckin[]
): string => {
  if (checkins.length < 7) {
    return 'Insufficient data for correlation analysis';
  }

  // Simple correlation: when sleep is low (<=2), check next day energy
  let lowSleepDays = 0;
  let lowEnergyAfterLowSleep = 0;

  for (let i = 0; i < checkins.length - 1; i++) {
    const current = checkins[i];
    const next = checkins[i + 1];

    const currentDate = new Date(current.date);
    const nextDate = new Date(next.date);
    const dayDiff = Math.abs((nextDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));

    if (dayDiff === 1 && current.sleepQuality <= 2) {
      lowSleepDays++;
      if (next.energy < current.energy) {
        lowEnergyAfterLowSleep++;
      }
    }
  }

  if (lowSleepDays === 0) {
    return 'No low sleep days detected for correlation';
  }

  const percentage = Math.round((lowEnergyAfterLowSleep / lowSleepDays) * 100);
  return `When sleep is low, energy next day is lower ${percentage}% of the time`;
};
