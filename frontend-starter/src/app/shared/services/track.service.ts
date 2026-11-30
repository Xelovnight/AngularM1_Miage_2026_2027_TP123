import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Page } from '../models/page.model';
import { Track, TrackMetadata, TrackSearchCriteria } from '../models/track.model';

// Tous les appels HTTP liés aux pistes
@Injectable({ providedIn: 'root' })
export class TrackService {
  private readonly http = inject(HttpClient);

  // mes pistes
  list(page = 1, limit = 5) {
    return this.http.get<Page<Track>>('/api/tracks', {
      params: { page, limit },
    });
  }

  // pistes publiques récentes (Explorer)
  listPublic(page = 1, limit = 10) {
    return this.http.get<Page<Track>>('/api/tracks/public', {
      params: { page, limit },
    });
  }

  // ce que mes amis me rendent accessible (visibilité "friends" ou partage)
  listSharedWithMe(page = 1, limit = 10) {
    return this.http.get<Page<Track>>('/api/tracks/shared-with-me', {
      params: { page, limit },
    });
  }

  // recherche : on n'envoie que les critères remplis
  search(criteria: TrackSearchCriteria, page = 1, limit = 10) {
    const params: Record<string, string | number> = { page, limit };
    for (const [name, value] of Object.entries(criteria)) {
      if (value !== undefined && value !== null && value !== '') params[name] = value;
    }
    return this.http.get<Page<Track>>('/api/tracks/search', { params });
  }

  // multipart/form-data : le fichier + les champs texte.
  // reportProgress + observe 'events' → on reçoit la progression de l'envoi
  upload(file: File, metadata: TrackMetadata): Observable<HttpEvent<Track>> {
    const body = new FormData();
    body.append('audio', file);
    body.append('title', metadata.title ?? '');
    if (metadata.visibility) body.append('visibility', metadata.visibility);
    // en multipart tout est texte ; champs vides = pas envoyés
    if (metadata.bpm != null) body.append('bpm', String(metadata.bpm));
    if (metadata.key) body.append('key', metadata.key);
    if (metadata.genre) body.append('genre', metadata.genre);
    if (metadata.tags?.length) body.append('tags', metadata.tags.join(','));
    return this.http.post<Track>('/api/tracks', body, {
      reportProgress: true,
      observe: 'events',
    });
  }

  // modification partielle (propriétaire)
  update(id: string, changes: TrackMetadata) {
    return this.http.patch<Track>(`/api/tracks/${id}`, changes);
  }

  // remplace toute la liste des amis destinataires
  setShares(id: string, userIds: string[]) {
    return this.http.put<Track>(`/api/tracks/${id}/shares`, { userIds });
  }

  // arrête le partage avec un ami
  unshare(id: string, userId: string) {
    return this.http.delete<Track>(`/api/tracks/${id}/shares/${userId}`);
  }

  // fichier audio en Blob (le JWT passe par l'intercepteur, pas possible avec <audio src>)
  audio(id: string) {
    return this.http.get(`/api/tracks/${id}/audio`, {
      responseType: 'blob',
    });
  }

  delete(id: string) {
    return this.http.delete<void>(`/api/tracks/${id}`);
  }
}
