import mongoose from "mongoose";
import { BPM_MAX, BPM_MIN, TITLE_MAX_LENGTH } from "../rules/tracks.js";
import { MINUTES_MAX, MINUTES_MIN, NOTE_MAX_LENGTH, SPEED_MAX, SPEED_MIN } from "../rules/practice.js";

// Une séance du journal de pratique.
// Le titre de la piste est recopié : le journal garde son historique
// même si la piste est supprimée ou n'est plus accessible ensuite.
const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    trackId: { type: mongoose.Schema.Types.ObjectId, ref: "Track", required: true },
    trackTitle: { type: String, required: true, maxlength: TITLE_MAX_LENGTH },
    minutes: { type: Number, required: true, min: MINUTES_MIN, max: MINUTES_MAX },
    bpm: { type: Number, min: BPM_MIN, max: BPM_MAX, default: null }, // tempo travaillé
    speed: { type: Number, min: SPEED_MIN, max: SPEED_MAX, default: null }, // vitesse du lecteur en %
    note: { type: String, trim: true, maxlength: NOTE_MAX_LENGTH, default: "" },
    shared: { type: Boolean, default: false }, // visible dans le fil de mes amis ?
    practicedAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// "Mon journal, du plus récent au plus ancien"
schema.index({ userId: 1, practicedAt: -1 });

export const PracticeSession = mongoose.model("PracticeSession", schema);
