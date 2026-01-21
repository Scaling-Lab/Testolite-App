import { CheckinRepository } from '../data/repositories/CheckinRepository';
import { SessionRepository } from '../data/repositories/SessionRepository';
import { RecommendationRepository } from '../data/repositories/RecommendationRepository';
import { resetDatabase } from '../data/sqlite-database';
import { Score } from '../domain/types';
import { formatDate } from '../domain/validation';
import { subDays } from 'date-fns';

export class DevService {
  private checkinRepo = new CheckinRepository();
  private sessionRepo = new SessionRepository();
  private recommendationRepo = new RecommendationRepository();

  async seedData(): Promise<void> {
    // Seed 14 days of realistic sample data
    const today = new Date();

    for (let i = 0; i < 14; i++) {
      const date = subDays(today, i);
      const dateStr = formatDate(date);

      // Check if a checkin already exists for this date
      const existing = await this.checkinRepo.getCheckinByDate(dateStr);
      if (existing) {
        console.log(`Skipping ${dateStr} - checkin already exists`);
        continue;
      }

      // Generate realistic scores with some variation
      const baseEnergy = 3 + Math.floor(Math.random() * 2);
      const baseDrive = 3 + Math.floor(Math.random() * 2);
      const baseMood = 3 + Math.floor(Math.random() * 2);
      const baseSleep = 3 + Math.floor(Math.random() * 2);

      // Add some patterns: lower sleep leads to lower energy next day
      const sleepPenalty = i > 0 && Math.random() > 0.7 ? -1 : 0;

      await this.checkinRepo.createCheckin({
        date: dateStr,
        energy: Math.max(1, Math.min(5, baseEnergy + sleepPenalty)) as Score,
        drive: Math.max(1, Math.min(5, baseDrive)) as Score,
        mood: Math.max(1, Math.min(5, baseMood)) as Score,
        motivation: Math.max(1, Math.min(5, baseDrive)) as Score,
        sleepQuality: Math.max(1, Math.min(5, baseSleep)) as Score,
        sessionCompleted: Math.random() > 0.3, // 70% session completion rate
        note: i % 3 === 0 ? 'Sample note' : undefined,
      });

      // Add some sessions
      if (Math.random() > 0.4) {
        await this.sessionRepo.createSession({
          startedAt: new Date(date.getTime() + 10 * 60 * 60 * 1000), // 10am
          durationSeconds: 720, // 12 minutes
          completed: true,
        });
      }
    }

    console.log('Seeded 14 days of sample data');
  }

  async resetDatabase(): Promise<void> {
    await resetDatabase();
    console.log('Database reset complete');
  }
}
