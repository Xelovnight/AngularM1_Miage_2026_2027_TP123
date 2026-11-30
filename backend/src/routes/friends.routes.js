import { Router } from "express";
import mongoose from "mongoose";
import { Friendship } from "../models/Friendship.js";
import { User } from "../models/User.js";
import { auth, validId } from "../middlewares/auth.js";
import { removeSharesBetween } from "../services/friendships.js";
import { recordActivity } from "../services/activity.js";
import {
  canAccept,
  canDeleteRequest,
  classifyFriendships,
  decideInvitation,
  friendshipPairKey,
} from "../rules/friends.js";

// Routes /api/friends : toutes protégées par le JWT.
// Une amitié = 1 document Friendship (requester → recipient), "pending" puis "accepted".
export const friendsRouter = Router();
friendsRouter.use(auth);

const requestId = validId("id", "Invitation inconnue");

// Passe une invitation à "accepted" + événement dans le fil de l'autre
async function acceptFriendship(friendship, userId) {
  friendship.status = "accepted";
  friendship.acceptedAt = new Date();
  await friendship.save();
  await recordActivity({ actorId: userId, type: "friend_accepted", targetId: friendship.requester });
}

// Page Amis : amis confirmés + invitations reçues + invitations envoyées.
// On ne renvoie que id + nom des autres (jamais leur email).
friendsRouter.get("/", async (req, res) => {
  const friendships = await Friendship.find({
    $or: [{ requester: req.auth.sub }, { recipient: req.auth.sub }],
  })
    .populate("requester", "name")
    .populate("recipient", "name")
    .lean();

  res.json(classifyFriendships(friendships, req.auth.sub));
});

// Inviter quelqu'un.
// Cas spécial : s'il m'avait déjà invité → invitation croisée = on devient amis direct.
friendsRouter.post("/requests", async (req, res) => {
  const recipientId = req.body?.userId;
  if (typeof recipientId !== "string") return res.status(400).json({ message: "userId requis" });
  if (!mongoose.isValidObjectId(recipientId)) {
    return res.status(404).json({ message: "Utilisateur inconnu" });
  }

  // une seule relation possible par paire (pairKey = les 2 ids triés)
  const isSelf = recipientId === String(req.auth.sub);
  const existing = isSelf
    ? null
    : await Friendship.findOne({ pairKey: friendshipPairKey(req.auth.sub, recipientId) });

  // decideInvitation (règle pure) : reject / accept / create
  const decision = decideInvitation(existing, req.auth.sub, recipientId);

  if (decision.action === "reject") {
    return res.status(decision.status).json({ message: decision.message });
  }

  if (decision.action === "accept") {
    await acceptFriendship(existing, req.auth.sub);
    return res.json({ friendshipId: existing.id, status: "accepted" });
  }

  if (!(await User.exists({ _id: recipientId }))) {
    return res.status(404).json({ message: "Utilisateur inconnu" });
  }
  const friendship = await Friendship.create({ requester: req.auth.sub, recipient: recipientId });
  res.status(201).json({ friendshipId: friendship.id, status: "pending" });
});

// Accepter une invitation (seulement celui qui l'a reçue)
friendsRouter.post("/requests/:id/accept", requestId, async (req, res) => {
  const friendship = await Friendship.findById(req.params.id);
  if (!canAccept(friendship, req.auth.sub)) {
    return res.status(404).json({ message: "Invitation inconnue" });
  }

  await acceptFriendship(friendship, req.auth.sub);
  res.json({ friendshipId: friendship.id, status: "accepted" });
});

// Refuser (destinataire) ou annuler (expéditeur) une invitation
friendsRouter.delete("/requests/:id", requestId, async (req, res) => {
  const friendship = await Friendship.findById(req.params.id);
  if (!canDeleteRequest(friendship, req.auth.sub)) {
    return res.status(404).json({ message: "Invitation inconnue" });
  }

  await friendship.deleteOne();
  res.status(204).end();
});

// Retirer un ami.
// → ses pistes "friends" deviennent inaccessibles tout de suite (canReadTrack vérifie l'amitié)
// → les partages nominatifs entre nous deux sont supprimés
friendsRouter.delete("/:userId", validId("userId", "Ami inconnu"), async (req, res) => {
  const friendship = await Friendship.findOneAndDelete({
    pairKey: friendshipPairKey(req.auth.sub, req.params.userId),
    status: "accepted",
  });
  if (!friendship) return res.status(404).json({ message: "Ami inconnu" });

  await removeSharesBetween(req.auth.sub, req.params.userId);
  res.status(204).end();
});
