import { CheckinRepository } from '../data/repositories/CheckinRepository';
import { TrendData, WeeklySummary } from '../domain/types';
import { generateTrendData, calculateWeeklySummary, calculateCorrelation } from '../domain/analytics';

export class AnalyticsService {
  private checkinRepo = new CheckinRepository();

  async getEnergyTrend(days: number): Promise<TrendData[]> {
    const checkins = await this.checkinRepo.getRecentCheckins(days);
    return generateTrendData(checkins, 'energy', days);
  }

  async getDriveTrend(days: number): Promise<TrendData[]> {
    const checkins = await this.checkinRepo.getRecentCheckins(days);
    return generateTrendData(checkins, 'drive', days);
  }

  async getSleepQualityTrend(days: number): Promise<TrendData[]> {
    const checkins = await this.checkinRepo.getRecentCheckins(days);
    return generateTrendData(checkins, 'sleepQuality', days);
  }

  async getWeeklySummary(): Promise<WeeklySummary> {
    const checkins = await this.checkinRepo.getRecentCheckins(7);
    return calculateWeeklySummary(checkins);
  }

  async getCorrelationInsight(): Promise<string> {
    const checkins = await this.checkinRepo.getRecentCheckins(30);
    return calculateCorrelation(checkins);
  }
}
