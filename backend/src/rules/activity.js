// Règles du fil d'activité des amis = fonctions pures.
// 4 types d'événements :
//   track_published → un ami rend une piste visible (amis ou public)
//   track_shared    → un ami me partage une piste
//   friend_accepted → un ami a accepté mon invitation
//   practice_logged → un ami partage une séance de son journal de pratique
import { idOf, sameId } from "./ids.js";
import { canReadTrack, toTrackForViewer } from "./tracks.js";

export const ACTIVITY_TYPES = ["track_published", "track_shared", "friend_accepted", "practice_logged"];
export const ACTIVITY_LIMIT_DEFAULT = 10;
export const ACTIVITY_LIMIT_MAX = 30;

// ?limit=10&before=<date ISO>
// before = curseur : "les événements plus anciens que cette date"
export function parseActivityQuery(query = {}) {
  const errors = [];
  const value = { limit: ACTIVITY_LIMIT_DEFAULT };

  if (query.limit !== undefined && query.limit !== "") {
    const limit = typeof query.limit === "string" ? Number(query.limit) : NaN;
    if (Number.isInteger(limit) && limit >= 1 && limit <= ACTIVITY_LIMIT_MAX) value.limit = limit;
    else errors.push(`limit doit être un entier entre 1 et ${ACTIVITY_LIMIT_MAX}`);
  }

  if (query.before !== undefined && query.before !== "") {
    const before = typeof query.before === "string" ? new Date(query.before) : null;
    if (before && !Number.isNaN(before.getTime())) value.before = before;
    else errors.push("before doit être une date ISO");
  }

  return { value, errors };
}

// "Publier" = sortir du privé. amis → public ne compte pas (les amis la voyaient déjà).
export function isPublication(previousVisibility, nextVisibility) {
  if (nextVisibility === undefined || nextVisibility === "private") return false;
  return (previousVisibility ?? "private") === "private";
}

// Nouveaux destinataires seulement (ceux qui l'avaient déjà ne comptent pas)
export function addedRecipients(previous = [], next = []) {
  const before = new Set(previous.map(String));
  return [...new Set(next.map(String))].filter((id) => !before.has(id));
}

// Filtre MongoDB des événements qui me concernent, venant de mes amis actuels.
// null si pas d'amis → pas besoin d'interroger la base.
export function activityCandidatesFilter(userId, friendIds, before) {
  if (friendIds.length === 0) return null;

  const filter = {
    actorId: { $in: friendIds },
    $or: [
      { type: "track_published" },
      { type: "track_shared", recipients: userId },
      { type: "friend_accepted", targetId: userId },
      { type: "practice_logged" }, // visible si je peux lire la piste (vérifié à la lecture)
    ],
  };
  if (before) filter.createdAt = { $lt: before };
  return filter;
}

// Vérification finale, au moment de la lecture :
// l'auteur est toujours mon ami ET je peux toujours lire la piste.
// → une piste redevenue privée, supprimée, ou un ancien ami disparaissent du fil.
export function isActivityVisible(activity, track, userId, friendIds) {
  const actorIsFriend = friendIds.some((id) => sameId(id, activity.actorId));
  if (!activity.actorId || !actorIsFriend) return false;

  if (activity.type === "friend_accepted") return sameId(activity.targetId, userId);
  if (!track) return false;

  const isForMe = (activity.recipients ?? []).some((id) => sameId(id, userId));
  if (activity.type === "track_shared" && !isForMe) return false;

  return canReadTrack(track, userId, friendIds);
}

// Format envoyé au frontend : auteur { id, name } + piste éventuelle
export function toActivityView(activity, track, viewerId) {
  const actor = { id: idOf(activity.actorId), name: activity.actorId?.name ?? "" };
  const view = { id: idOf(activity._id), type: activity.type, createdAt: activity.createdAt, actor };
  if (track) {
    view.track = toTrackForViewer(track, viewerId);
    // publication/partage : l'auteur est le propriétaire. Une séance peut porter sur la piste d'un autre.
    if (sameId(track.ownerId, activity.actorId)) view.track.ownerName = actor.name;
  }
  if (activity.type === "practice_logged") view.minutes = activity.minutes;
  return view;
}

// Page pleine → il y a peut-être une suite : curseur = date du dernier événement lu
export function nextActivityCursor(scanned, limit) {
  return scanned.length === limit ? scanned[scanned.length - 1].createdAt : null;
}
