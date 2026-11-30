import { Friendship } from "../models/Friendship.js";
import { Track } from "../models/Track.js";
import { friendIdsFrom } from "../rules/friends.js";

// Requêtes réutilisées par plusieurs routes.

// Ids de mes amis confirmés (sert au contrôle d'accès des pistes)
export async function friendIdsOf(userId) {
  const friendships = await Friendship.find({
    status: "accepted",
    $or: [{ requester: userId }, { recipient: userId }],
  }).lean();
  return friendIdsFrom(friendships, userId);
}

// Quand A et B ne sont plus amis : on retire les partages entre eux, dans les deux sens.
// (s'ils redeviennent amis, les anciens partages ne reviennent pas tout seuls)
export async function removeSharesBetween(a, b) {
  await Track.updateMany({ ownerId: a, sharedWith: b }, { $pull: { sharedWith: b } });
  await Track.updateMany({ ownerId: b, sharedWith: a }, { $pull: { sharedWith: a } });
}
