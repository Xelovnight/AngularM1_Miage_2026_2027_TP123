import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivityFeed } from '../models/activity.model';

// Fil d'activité des amis, page par page (curseur before)
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);

  // sans before → les événements les plus récents
  feed(before?: string | null, limit = 10) {
    const params: Record<string, string | number> = { limit };
    if (before) params['before'] = before;
    return this.http.get<ActivityFeed>('/api/activity', { params });
  }
}
