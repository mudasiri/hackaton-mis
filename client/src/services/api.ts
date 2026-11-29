import type { Applicant, ApplicationStatus, ApplicantScores, CheckInMap, ImportSummary } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

class CloudApiService {
  private isOnlineState: boolean = true;
  private lastSyncTime: string = '';

  constructor() {
    this.lastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  get isOnline(): boolean {
    return this.isOnlineState;
  }

  get lastSync(): string {
    return this.lastSyncTime;
  }

  private async fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 6000): Promise<Response> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${API_BASE}${url}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
      });
      clearTimeout(id);
      this.isOnlineState = true;
      this.lastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return response;
    } catch (err) {
      clearTimeout(id);
      this.isOnlineState = false;
      throw err;
    }
  }

  /**
   * Sync complete database payload (applicants, checkins, import history, version)
   */
  async getFullSync(currentVersion = 0): Promise<{
    applicants: Applicant[];
    checkInMap: CheckInMap;
    importHistory: ImportSummary[];
    version: number;
    changed: boolean;
  } | null> {
    try {
      const res = await this.fetchWithTimeout(`/api/sync?version=${currentVersion}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async updateStatus(id: string, status: ApplicationStatus): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout(`/api/applicants/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async updateScores(id: string, scores: ApplicantScores): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout(`/api/applicants/${id}/scores`, {
        method: 'PATCH',
        body: JSON.stringify({ scores })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async updateApplicant(id: string, updates: Partial<Applicant>): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout(`/api/applicants/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async batchUpdateStatus(ids: string[], status: ApplicationStatus): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/applicants/batch-status', {
        method: 'POST',
        body: JSON.stringify({ ids, status })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async createTeam(newTeamApplicant: Applicant): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/teams', {
        method: 'POST',
        body: JSON.stringify(newTeamApplicant)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async assignIndividualToTeam(individualId: string, teamId: string): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/teams/match', {
        method: 'POST',
        body: JSON.stringify({ individualId, teamId })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async importApplicants(incoming: Applicant[], fileName: string, updateExisting: boolean): Promise<ImportSummary | null> {
    try {
      const res = await this.fetchWithTimeout('/api/applicants/import', {
        method: 'POST',
        body: JSON.stringify({ incoming, fileName, updateExisting })
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async resetToSampleData(): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/reset', { method: 'POST' });
      return res.ok;
    } catch {
      return false;
    }
  }

  async clearAllApplications(): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/clear', { method: 'POST' });
      return res.ok;
    } catch {
      return false;
    }
  }

  async toggleCheckIn(participantKey: string, day: string, notes?: string): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/checkins/toggle', {
        method: 'POST',
        body: JSON.stringify({ participantKey, day, notes })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async batchCheckInTeam(applicantId: string, day: string, checkedIn: boolean): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/checkins/team', {
        method: 'POST',
        body: JSON.stringify({ applicantId, day, checkedIn })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async batchCheckInAll(keys: string[], day: string, checkedIn: boolean): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/checkins/batch', {
        method: 'POST',
        body: JSON.stringify({ keys, day, checkedIn })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async resetCheckIns(day?: string): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout('/api/checkins/reset', {
        method: 'POST',
        body: JSON.stringify({ day })
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const cloudApi = new CloudApiService();
