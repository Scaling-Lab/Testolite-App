import { RecommendationRepository } from '../data/repositories/RecommendationRepository';
import { Recommendation, RecommendationStatus } from '../domain/types';
import { formatDate } from '../domain/validation';

export class RecommendationService {
  private recommendationRepo = new RecommendationRepository();

  async getTodayRecommendation(): Promise<Recommendation | null> {
    const today = formatDate(new Date());
    return await this.recommendationRepo.getRecommendationByDate(today);
  }

  async getRecentRecommendations(limit: number = 7): Promise<Recommendation[]> {
    return await this.recommendationRepo.getRecentRecommendations(limit);
  }

  async acceptRecommendation(id: string): Promise<Recommendation> {
    return await this.recommendationRepo.updateStatus(id, 'accepted');
  }

  async dismissRecommendation(id: string): Promise<Recommendation> {
    return await this.recommendationRepo.updateStatus(id, 'dismissed');
  }
}
