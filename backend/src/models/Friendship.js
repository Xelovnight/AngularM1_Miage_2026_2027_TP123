import mongoose from "mongoose";
import { FRIENDSHIP_STATUSES, friendshipPairKey } from "../rules/friends.js";

// Une amitié, de l'invitation à l'acceptation.
// 1 seul document par paire : pairKey (ids triés) a un index unique.
const schema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: FRIENDSHIP_STATUSES, default: "pending" },
    acceptedAt: { type: Date, default: null },
    pairKey: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

// Retrouver vite les amitiés d'un utilisateur, dans les deux sens
schema.index({ requester: 1, status: 1 });
schema.index({ recipient: 1, status: 1 });

// pairKey toujours calculée par le serveur (jamais envoyée par le client)
schema.pre("validate", function () {
  if (this.requester && this.recipient) {
    this.pairKey = friendshipPairKey(this.requester, this.recipient);
  }
});

export const Friendship = mongoose.model("Friendship", schema);
