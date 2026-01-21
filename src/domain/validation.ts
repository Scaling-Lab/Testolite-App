import { Score } from './types';

export const isValidScore = (value: number): value is Score => {
  return Number.isInteger(value) && value >= 1 && value <= 5;
};

export const validateScore = (value: number): Score => {
  if (!isValidScore(value)) {
    throw new Error(`Invalid score: ${value}. Must be an integer between 1 and 5.`);
  }
  return value;
};

export const validateDateFormat = (date: string): boolean => {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(date)) return false;

  const d = new Date(date);
  return d instanceof Date && !isNaN(d.getTime());
};

export const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseDate = (dateString: string): Date => {
  if (!validateDateFormat(dateString)) {
    throw new Error(`Invalid date format: ${dateString}`);
  }
  return new Date(dateString);
};
