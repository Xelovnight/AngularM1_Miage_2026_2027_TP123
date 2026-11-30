import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import {
  FriendsOverview,
  FriendshipStatus,
  PublicUser,
} from '../models/friend.model';

const EMPTY_OVERVIEW: FriendsOverview = { friends: [], incoming: [], outgoing: [] };

// Appels HTTP du réseau d'amis.
// La dernière vue d'ensemble est gardée dans un signal : la barre de navigation
// peut afficher le nombre d'invitations reçues sans ouvrir la page Amis.
@Injectable({ providedIn: 'root' })
export class FriendService {
  private readonly http = inject(HttpClient);

  readonly overview = signal<FriendsOverview>(EMPTY_OVERVIEW);
  readonly incomingCount = computed(() => this.overview().incoming.length);

  // GET /api/friends + mise à jour du signal overview
  refresh() {
    return this.http
      .get<FriendsOverview>('/api/friends')
      .pipe(tap((overview) => this.overview.set(overview)));
  }

  // à la déconnexion
  clear(): void {
    this.overview.set(EMPTY_OVERVIEW);
  }

  // nom qui contient q, ou email exact
  searchUsers(q: string) {
    return this.http.get<PublicUser[]>('/api/users/search', { params: { q } });
  }

  invite(userId: string) {
    return this.http.post<FriendshipStatus>('/api/friends/requests', { userId });
  }

  accept(friendshipId: string) {
    return this.http.post<FriendshipStatus>(`/api/friends/requests/${friendshipId}/accept`, {});
  }

  // refuser une invitation reçue ou annuler une invitation envoyée
  deleteRequest(friendshipId: string) {
    return this.http.delete<void>(`/api/friends/requests/${friendshipId}`);
  }

  removeFriend(userId: string) {
    return this.http.delete<void>(`/api/friends/${userId}`);
  }
}
