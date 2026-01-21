import { SessionRepository } from '../data/repositories/SessionRepository';
import { Session } from '../domain/types';

export class SessionService {
  private sessionRepo = new SessionRepository();

  async getRecentSessions(limit: number = 10): Promise<Session[]> {
    return await this.sessionRepo.getRecentSessions(limit);
  }

  async getLastSession(): Promise<Session | null> {
    const sessions = await this.sessionRepo.getRecentSessions(1);
    return sessions.length > 0 ? sessions[0] : null;
  }

  async completeSession(startedAt: Date, durationSeconds: number): Promise<Session> {
    return await this.sessionRepo.createSession({
      startedAt,
      durationSeconds,
      completed: true,
    });
  }
}
