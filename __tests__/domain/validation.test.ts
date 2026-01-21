import { isValidScore, validateScore, validateDateFormat, formatDate } from '../../src/domain/validation';

describe('Validation', () => {
  describe('isValidScore', () => {
    it('should return true for valid scores (1-5)', () => {
      expect(isValidScore(1)).toBe(true);
      expect(isValidScore(2)).toBe(true);
      expect(isValidScore(3)).toBe(true);
      expect(isValidScore(4)).toBe(true);
      expect(isValidScore(5)).toBe(true);
    });

    it('should return false for invalid scores', () => {
      expect(isValidScore(0)).toBe(false);
      expect(isValidScore(6)).toBe(false);
      expect(isValidScore(3.5)).toBe(false);
      expect(isValidScore(-1)).toBe(false);
    });
  });

  describe('validateScore', () => {
    it('should return score if valid', () => {
      expect(validateScore(3)).toBe(3);
      expect(validateScore(5)).toBe(5);
    });

    it('should throw error if invalid', () => {
      expect(() => validateScore(0)).toThrow();
      expect(() => validateScore(6)).toThrow();
      expect(() => validateScore(2.5)).toThrow();
    });
  });

  describe('validateDateFormat', () => {
    it('should return true for valid YYYY-MM-DD format', () => {
      expect(validateDateFormat('2024-01-15')).toBe(true);
      expect(validateDateFormat('2025-12-31')).toBe(true);
    });

    it('should return false for invalid formats', () => {
      expect(validateDateFormat('2024/01/15')).toBe(false);
      expect(validateDateFormat('15-01-2024')).toBe(false);
      expect(validateDateFormat('invalid')).toBe(false);
    });
  });

  describe('formatDate', () => {
    it('should format Date to YYYY-MM-DD', () => {
      const date = new Date('2024-03-15T10:00:00Z');
      const formatted = formatDate(date);
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});
