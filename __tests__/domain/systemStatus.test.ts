import { calculateSystemStatus } from '../../src/domain/systemStatus';
import { DailyCheckin } from '../../src/domain/types';
import { subDays } from 'date-fns';
import { formatDate } from '../../src/domain/validation';

const createCheckin = (daysAgo: number, energy: number, drive: number): DailyCheckin => ({
  id: `${daysAgo}`,
  date: formatDate(subDays(new Date(), daysAgo)),
  energy: energy as any,
  drive: drive as any,
  mood: 3,
  motivation: 3,
  sleepQuality: 3,
  sessionCompleted: true,
  createdAt: new Date(),
});

describe('System Status', () => {
  it('should return OFFLINE when no checkins', () => {
    const status = calculateSystemStatus([]);
    expect(status).toBe('OFFLINE');
  });

  it('should return ON when 5+ checkins in last 7 days with avg score >= 3', () => {
    const checkins = [
      createCheckin(0, 4, 4),
      createCheckin(1, 4, 4),
      createCheckin(2, 3, 3),
      createCheckin(3, 4, 4),
      createCheckin(4, 5, 4),
    ];

    const status = calculateSystemStatus(checkins);
    expect(status).toBe('ON');
  });

  it('should return WARMING when 3-4 checkins in last 7 days', () => {
    const checkins = [
      createCheckin(0, 3, 3),
      createCheckin(1, 3, 3),
      createCheckin(2, 3, 3),
    ];

    const status = calculateSystemStatus(checkins);
    expect(status).toBe('WARMING');
  });

  it('should return OFFLINE when consistency is low', () => {
    const checkins = [
      createCheckin(0, 2, 2),
      createCheckin(1, 2, 2),
    ];

    const status = calculateSystemStatus(checkins);
    expect(status).toBe('OFFLINE');
  });
});
