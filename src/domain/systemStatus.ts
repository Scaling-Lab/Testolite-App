import { DailyCheckin, SystemStatus } from './types';
import { formatDate } from './validation';
import { subDays } from 'date-fns';

export const calculateSystemStatus = (
  recentCheckins: DailyCheckin[]
): SystemStatus => {
  if (recentCheckins.length === 0) {
    return 'OFFLINE';
  }

  const today = formatDate(new Date());
  const last7Days = Array.from({ length: 7 }, (_, i) =>
    formatDate(subDays(new Date(), i))
  );

  // Count how many of the last 7 days have check-ins
  const checkinsInLast7Days = recentCheckins.filter(c =>
    last7Days.includes(c.date)
  );

  const consistency = checkinsInLast7Days.length;

  // Calculate average scores for last 7 days
  let totalScore = 0;
  checkinsInLast7Days.forEach(c => {
    totalScore += (c.energy + c.drive) / 2;
  });

  const averageScore = consistency > 0 ? totalScore / consistency : 0;

  // ON: 5+ check-ins in last 7 days AND average score >= 3
  if (consistency >= 5 && averageScore >= 3) {
    return 'ON';
  }

  // WARMING: 3-4 check-ins OR average score 2-3
  if (consistency >= 3 || (consistency > 0 && averageScore >= 2)) {
    return 'WARMING';
  }

  return 'OFFLINE';
};

export const getSystemStatusColor = (status: SystemStatus): string => {
  switch (status) {
    case 'ON':
      return '#10B981'; // green
    case 'WARMING':
      return '#F59E0B'; // amber
    case 'OFFLINE':
      return '#6B7280'; // gray
  }
};

export const getSystemStatusMessage = (status: SystemStatus): string => {
  switch (status) {
    case 'ON':
      return 'System operating at peak performance';
    case 'WARMING':
      return 'Building momentum, maintain consistency';
    case 'OFFLINE':
      return 'System idle, initiate protocol';
  }
};
