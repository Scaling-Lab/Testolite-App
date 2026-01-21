import { CheckinRepository } from '../data/repositories/CheckinRepository';
import { RecommendationRepository } from '../data/repositories/RecommendationRepository';
import { DailyCheckin, Score, SystemStatus } from '../domain/types';
import { formatDate } from '../domain/validation';
import { calculateSystemStatus } from '../domain/systemStatus';
import { generateRecommendation } from '../domain/recommendations';

export class CheckinService {
  private checkinRepo = new CheckinRepository();
  private recommendationRepo = new RecommendationRepository();

  async getTodayCheckin(): Promise<DailyCheckin | null> {
    const today = formatDate(new Date());
    return await this.checkinRepo.getCheckinByDate(today);
  }

  async canCheckInToday(): Promise<boolean> {
    const existing = await this.getTodayCheckin();
    return existing === null;
  }

  async submitCheckin(data: {
    energy: Score;
    drive: Score;
    mood: Score;
    motivation: Score;
    sleepQuality: Score;
    sleepHours?: number;
    sessionCompleted: boolean;
    note?: string;
  }): Promise<DailyCheckin> {
    const today = formatDate(new Date());

    const checkin = await this.checkinRepo.createCheckin({
      date: today,
      ...data,
    });

    // Generate and store today's recommendation
    await this.generateTodayRecommendation();

    return checkin;
  }

  async getRecentCheckins(limit: number = 30): Promise<DailyCheckin[]> {
    return await this.checkinRepo.getRecentCheckins(limit);
  }

  async getCheckinByDate(date: string): Promise<DailyCheckin | null> {
    return await this.checkinRepo.getCheckinByDate(date);
  }

  async getCheckinsBetweenDates(startDate: string, endDate: string): Promise<DailyCheckin[]> {
    return await this.checkinRepo.getCheckinsBetweenDates(startDate, endDate);
  }

  async getSystemStatus(): Promise<SystemStatus> {
    const recentCheckins = await this.checkinRepo.getRecentCheckins(7);
    return calculateSystemStatus(recentCheckins);
  }

  async getStreak(): Promise<number> {
    const checkins = await this.checkinRepo.getRecentCheckins(30);
    if (checkins.length === 0) return 0;

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 30; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dateStr = formatDate(checkDate);

      const hasCheckin = checkins.some(c => c.date === dateStr);
      if (hasCheckin) {
        streak++;
      } else if (i > 0) {
        // Don't break streak if today hasn't been checked yet
        break;
      }
    }

    return streak;
  }

  private async generateTodayRecommendation(): Promise<void> {
    const today = formatDate(new Date());

    // Check if recommendation already exists for today
    const existing = await this.recommendationRepo.getRecommendationByDate(today);
    if (existing) return;

    // Get recent checkins to generate recommendation
    const recentCheckins = await this.checkinRepo.getRecentCheckins(7);
    const recommendation = generateRecommendation(recentCheckins);

    await this.recommendationRepo.createRecommendation({
      ...recommendation,
      status: 'new',
    });
  }
}
