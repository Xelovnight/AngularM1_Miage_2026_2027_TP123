// Règles métier des amitiés = fonctions pures.
// Une amitié = 1 document par paire d'utilisateurs :
//   "pending"  → requester a invité recipient, pas encore de réponse
//   "accepted" → ils sont amis
// Refuser, annuler ou retirer un ami = supprimer le document.
import { idOf, sameId } from "./ids.js";

export const FRIENDSHIP_STATUSES = ["pending", "accepted"];

// Même clé pour A→B et B→A : l'index unique bloque les doublons
export function friendshipPairKey(a, b) {
  return [String(a), String(b)].sort().join(":");
}

// L'autre personne de l'amitié, vue depuis userId
export function otherMember(friendship, userId) {
  return sameId(friendship.requester, userId) ? friendship.recipient : friendship.requester;
}

function isMember(friendship, userId) {
  return sameId(friendship.requester, userId) || sameId(friendship.recipient, userId);
}

// Ids de mes amis confirmés (utilisés partout pour le contrôle d'accès)
export function friendIdsFrom(friendships, userId) {
  return friendships
    .filter((f) => f.status === "accepted" && isMember(f, userId))
    .map((f) => idOf(otherMember(f, userId)));
}

// Que faire quand requesterId invite recipientId ?
//   create → nouvelle invitation
//   accept → l'autre m'avait déjà invité : on devient amis direct
//   reject → impossible (avec le code HTTP et le message)
export function decideInvitation(existing, requesterId, recipientId) {
  if (sameId(requesterId, recipientId)) {
    return { action: "reject", status: 400, message: "Impossible de s'inviter soi-même" };
  }
  if (!existing) return { action: "create" };
  if (existing.status === "accepted") {
    return { action: "reject", status: 409, message: "Vous êtes déjà amis" };
  }
  if (sameId(existing.requester, requesterId)) {
    return { action: "reject", status: 409, message: "Invitation déjà envoyée" };
  }
  return { action: "accept" };
}

// Seul le destinataire accepte une invitation en attente
export function canAccept(friendship, userId) {
  return friendship?.status === "pending" && sameId(friendship.recipient, userId);
}

// Les deux peuvent supprimer une invitation en attente (refuser / annuler)
export function canDeleteRequest(friendship, userId) {
  return friendship?.status === "pending" && isMember(friendship, userId);
}

// Un autre utilisateur = { id, name } seulement, jamais son email
function publicUser(user) {
  return { id: idOf(user), name: user?.name ?? null };
}

// Range mes amitiés en 3 listes pour la page Amis.
// (requester et recipient sont "peuplés" avec leur nom)
export function classifyFriendships(friendships, userId) {
  const overview = { friends: [], incoming: [], outgoing: [] };

  for (const f of friendships) {
    if (!isMember(f, userId)) continue;
    const entry = { friendshipId: idOf(f._id), user: publicUser(otherMember(f, userId)) };

    if (f.status === "accepted") {
      overview.friends.push({ ...entry, since: f.acceptedAt ?? f.updatedAt ?? null });
    } else if (sameId(f.recipient, userId)) {
      overview.incoming.push({ ...entry, createdAt: f.createdAt ?? null });
    } else {
      overview.outgoing.push({ ...entry, createdAt: f.createdAt ?? null });
    }
  }

  overview.friends.sort((a, b) => (a.user.name ?? "").localeCompare(b.user.name ?? "", "fr"));
  return overview;
}

// Recherche d'utilisateurs : 2 à 50 caractères
export function parseUserSearch(raw) {
  if (typeof raw !== "string") return { error: "Paramètre q requis" };
  const q = raw.trim();
  if (q.length < 2) return { error: "Saisissez au moins 2 caractères" };
  if (q.length > 50) return { error: "La recherche dépasse 50 caractères" };
  return { q };
}
