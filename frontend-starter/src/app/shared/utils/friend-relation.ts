import { FriendRelation, FriendsOverview } from '../models/friend.model';

// Ma relation avec userId → choisit le bouton dans la recherche
// (Inviter / Accepter / Invitation envoyée / Ami)
export function relationOf(userId: string, overview: FriendsOverview): FriendRelation {
  if (overview.friends.some((f) => f.user.id === userId)) return 'friend';
  if (overview.incoming.some((r) => r.user.id === userId)) return 'incoming';
  if (overview.outgoing.some((r) => r.user.id === userId)) return 'outgoing';
  return 'none';
}
