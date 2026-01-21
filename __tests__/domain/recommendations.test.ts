import { generateRecommendation } from '../../src/domain/recommendations';
import { DailyCheckin } from '../../src/domain/types';

const createCheckin = (overrides: Partial<DailyCheckin>): DailyCheckin => ({
  id: '1',
  date: '2024-01-15',
  energy: 3,
  drive: 3,
  mood: 3,
  motivation: 3,
  sleepQuality: 3,
  sessionCompleted: true,
  createdAt: new Date(),
  ...overrides,
});

describe('Recommendation Engine', () => {
  it('should recommend Sleep Lever when sleep quality is low for 2 of last 3 days', () => {
    const checkins = [
      createCheckin({ date: '2024-01-15', sleepQuality: 2 }),
      createCheckin({ date: '2024-01-14', sleepQuality: 1 }),
      createCheckin({ date: '2024-01-13', sleepQuality: 4 }),
    ];

    const recommendation = generateRecommendation(checkins);
    expect(recommendation.type).toBe('sleep');
    expect(recommendation.title).toBe('Sleep Lever');
  });

  it('should recommend Consistency Lever when no sessions completed in last 2 days', () => {
    const checkins = [
      createCheckin({ date: '2024-01-15', sessionCompleted: false, sleepQuality: 4 }),
      createCheckin({ date: '2024-01-14', sessionCompleted: false, sleepQuality: 4 }),
    ];

    const recommendation = generateRecommendation(checkins);
    expect(recommendation.type).toBe('consistency');
    expect(recommendation.title).toBe('Consistency Lever');
  });

  it('should recommend Recovery Lever when energy and mood are low', () => {
    const checkins = [
      createCheckin({ date: '2024-01-15', energy: 2, mood: 2, sleepQuality: 4, sessionCompleted: true }),
      createCheckin({ date: '2024-01-14', energy: 1, mood: 2, sleepQuality: 4, sessionCompleted: true }),
      createCheckin({ date: '2024-01-13', energy: 3, mood: 3, sleepQuality: 4, sessionCompleted: true }),
    ];

    const recommendation = generateRecommendation(checkins);
    expect(recommendation.type).toBe('recovery');
    expect(recommendation.title).toBe('Recovery Lever');
  });

  it('should recommend Maintain when all metrics are good', () => {
    const checkins = [
      createCheckin({ date: '2024-01-15', energy: 4, mood: 4, sleepQuality: 4, sessionCompleted: true }),
      createCheckin({ date: '2024-01-14', energy: 5, mood: 5, sleepQuality: 5, sessionCompleted: true }),
      createCheckin({ date: '2024-01-13', energy: 4, mood: 4, sleepQuality: 4, sessionCompleted: true }),
    ];

    const recommendation = generateRecommendation(checkins);
    expect(recommendation.type).toBe('maintain');
    expect(recommendation.title).toBe('Maintain Protocol');
  });
});
