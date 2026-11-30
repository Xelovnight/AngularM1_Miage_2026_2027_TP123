import { PublicUser } from './friend.model';
import { Track } from './track.model';

// Les 4 types d'événements du fil d'activité
export type ActivityType = 'track_published' | 'track_shared' | 'friend_accepted' | 'practice_logged';

// Un événement renvoyé par GET /api/activity
export interface Activity {
  id: string;
  type: ActivityType;
  createdAt: string;
  actor: PublicUser;
  track?: Track; // tous les types sauf friend_accepted
  minutes?: number; // practice_logged : durée de la séance
}

// Réponse de GET /api/activity. nextBefore = curseur de la page suivante (null = fin)
export interface ActivityFeed {
  items: Activity[];
  nextBefore: string | null;
}
