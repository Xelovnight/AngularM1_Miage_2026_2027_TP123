import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NewPracticeSession, PracticeJournal, PracticeSession, PracticeStats } from '../models/practice.model';

// Journal de pratique (/api/practice) : noter, lister, statistiques, supprimer
@Injectable({ providedIn: 'root' })
export class PracticeService {
  private readonly http = inject(HttpClient);

  create(session: NewPracticeSession) {
    return this.http.post<PracticeSession>('/api/practice', session);
  }

  // sans before → les séances les plus récentes
  list(before?: string | null, limit = 10) {
    const params: Record<string, string | number> = { limit };
    if (before) params['before'] = before;
    return this.http.get<PracticeJournal>('/api/practice', { params });
  }

  // tz = décalage du navigateur : les journées sont coupées à minuit chez moi, pas en UTC
  stats(tzOffset = new Date().getTimezoneOffset()) {
    return this.http.get<PracticeStats>('/api/practice/stats', { params: { tz: tzOffset } });
  }

  remove(id: string) {
    return this.http.delete<void>(`/api/practice/${id}`);
  }
}
