import mongoose from "mongoose";
import { ACTIVITY_TYPES } from "../rules/activity.js";

const isTrackEvent = function () {
  return this.type !== "friend_accepted"; // tous les autres types parlent d'une piste
};
const isPracticeEvent = function () {
  return this.type === "practice_logged";
};

// Un événement du fil d'activité.
// On ne copie pas la piste : elle est relue (et l'accès revérifié) à l'affichage.
const schema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    // piste concernée (publication, partage)
    trackId: { type: mongoose.Schema.Types.ObjectId, ref: "Track", default: null, required: isTrackEvent },
    // friend_accepted : celui dont l'invitation a été acceptée
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      required: function () {
        return this.type === "friend_accepted";
      },
    },
    // track_shared : amis ajoutés par ce partage
    recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // practice_logged : la séance (pour supprimer l'événement avec elle) et sa durée
    practiceId: { type: mongoose.Schema.Types.ObjectId, ref: "PracticeSession", default: null, required: isPracticeEvent },
    minutes: { type: Number, default: null, required: isPracticeEvent },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Lire le fil (événements de mes amis, récents d'abord) et nettoyer une piste supprimée
schema.index({ actorId: 1, createdAt: -1 });
schema.index({ trackId: 1 });
schema.index({ practiceId: 1 }, { sparse: true });

export const Activity = mongoose.model("Activity", schema);
