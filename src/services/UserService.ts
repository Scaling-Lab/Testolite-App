import * as SecureStore from 'expo-secure-store';
import { ProfileRepository } from '../data/repositories/ProfileRepository';
import { Profile, GoalType } from '../domain/types';

const USER_ID_KEY = 'testolite_user_id';
const ONBOARDING_COMPLETE_KEY = 'testolite_onboarding_complete';

export class UserService {
  private profileRepo = new ProfileRepository();

  async getUserId(): Promise<string> {
    let userId = await SecureStore.getItemAsync(USER_ID_KEY);
    if (!userId) {
      userId = this.generateUserId();
      await SecureStore.setItemAsync(USER_ID_KEY, userId);
    }
    return userId;
  }

  async isOnboardingComplete(): Promise<boolean> {
    const value = await SecureStore.getItemAsync(ONBOARDING_COMPLETE_KEY);
    return value === 'true';
  }

  async completeOnboarding(data: {
    timezone: string;
    goalPrimary: GoalType;
    remindersEnabled: boolean;
  }): Promise<Profile> {
    await this.getUserId(); // Ensure user ID exists

    const profile = await this.profileRepo.createProfile(data);
    await SecureStore.setItemAsync(ONBOARDING_COMPLETE_KEY, 'true');

    return profile;
  }

  async getProfile(): Promise<Profile | null> {
    return await this.profileRepo.getProfile();
  }

  async updateProfile(updates: Partial<{
    timezone: string;
    goalPrimary: GoalType;
    remindersEnabled: boolean;
  }>): Promise<Profile> {
    return await this.profileRepo.updateProfile(updates);
  }

  private generateUserId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
