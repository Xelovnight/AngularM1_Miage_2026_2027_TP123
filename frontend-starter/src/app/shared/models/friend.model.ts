// Un autre utilisateur vu par l'API amis : id + nom, jamais l'email
export interface PublicUser {
  id: string;
  name: string;
}

// Un ami confirmé
export interface Friend {
  friendshipId: string;
  user: PublicUser;
  since: string | null;
}

// Une invitation en attente (reçue ou envoyée)
export interface FriendRequest {
  friendshipId: string;
  user: PublicUser;
  createdAt: string | null;
}

// Réponse de GET /api/friends
export interface FriendsOverview {
  friends: Friend[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

// Réponse de POST /api/friends/requests et .../accept
export interface FriendshipStatus {
  friendshipId: string;
  status: 'pending' | 'accepted';
}

// Ma relation avec un autre utilisateur
export type FriendRelation = 'friend' | 'incoming' | 'outgoing' | 'none';
