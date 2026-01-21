// Week date utilities for weekly tracking
// Week starts on Monday (ISO 8601)

import { formatDate } from '../../domain/validation';

/**
 * Get the Monday (start) of the week for a given date
 */
export const getWeekStart = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  // Sunday is 0, so we need to handle it specially
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Get the Sunday (end) of the week for a given date
 */
export const getWeekEnd = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  // Sunday is 0, so diff is 0 for Sunday, positive for other days
  const diff = day === 0 ? 0 : 7 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(23, 59, 59, 999);
  return d;
};

/**
 * Get the start and end dates of a week
 */
export const getWeekRange = (weekStart: Date): { start: Date; end: Date } => {
  const start = new Date(weekStart);
  start.setHours(0, 0, 0, 0);

  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

/**
 * Shift a week start date by a number of weeks
 * Positive = forward, negative = backward
 */
export const shiftWeek = (weekStart: Date, deltaWeeks: number): Date => {
  const d = new Date(weekStart);
  d.setDate(d.getDate() + (deltaWeeks * 7));
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Format a week range for display (e.g., "Jan 8 - Jan 14")
 */
export const formatWeekRange = (weekStart: Date): string => {
  const { start, end } = getWeekRange(weekStart);

  const startMonth = start.toLocaleDateString('en-US', { month: 'short' });
  const startDay = start.getDate();
  const endMonth = end.toLocaleDateString('en-US', { month: 'short' });
  const endDay = end.getDate();

  // If same month, show "Jan 8 - 14"
  if (startMonth === endMonth) {
    return `${startMonth} ${startDay} - ${endDay}`;
  }
  // Different months, show "Jan 29 - Feb 4"
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
};

/**
 * Check if a week is in the future (any day after today)
 */
export const isWeekInFuture = (weekStart: Date): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weekStartClean = new Date(weekStart);
  weekStartClean.setHours(0, 0, 0, 0);

  return weekStartClean > today;
};

/**
 * Check if the week contains today
 */
export const isCurrentWeek = (weekStart: Date): boolean => {
  const today = new Date();
  const currentWeekStart = getWeekStart(today);

  const weekStartClean = new Date(weekStart);
  weekStartClean.setHours(0, 0, 0, 0);
  currentWeekStart.setHours(0, 0, 0, 0);

  return weekStartClean.getTime() === currentWeekStart.getTime();
};

/**
 * Get the week label (e.g., "This Week", "Last Week", "Dec 25 - Dec 31")
 */
export const getWeekLabel = (weekStart: Date): string => {
  const today = new Date();
  const currentWeekStart = getWeekStart(today);
  const lastWeekStart = shiftWeek(currentWeekStart, -1);

  const weekStartClean = new Date(weekStart);
  weekStartClean.setHours(0, 0, 0, 0);
  currentWeekStart.setHours(0, 0, 0, 0);
  lastWeekStart.setHours(0, 0, 0, 0);

  if (weekStartClean.getTime() === currentWeekStart.getTime()) {
    return 'This Week';
  }
  if (weekStartClean.getTime() === lastWeekStart.getTime()) {
    return 'Last Week';
  }
  return formatWeekRange(weekStart);
};

/**
 * Get formatted date strings for a week range (for database queries)
 */
export const getWeekDateStrings = (weekStart: Date): { startStr: string; endStr: string } => {
  const { start, end } = getWeekRange(weekStart);
  return {
    startStr: formatDate(start),
    endStr: formatDate(end),
  };
};

/**
 * Get an array of all 7 day names for a week (Mon-Sun)
 */
export const getWeekDayNames = (): string[] => {
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
};

/**
 * Get an array of all 7 dates in a week
 */
export const getWeekDates = (weekStart: Date): Date[] => {
  const dates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    dates.push(d);
  }
  return dates;
};
