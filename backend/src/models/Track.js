import mongoose from "mongoose";
import {
  BPM_MAX,
  BPM_MIN,
  GENRE_MAX_LENGTH,
  MUSICAL_KEYS,
  TITLE_MAX_LENGTH,
  VISIBILITIES,
} from "../rules/tracks.js";

// Métadonnées d'une piste. Le fichier audio, lui, reste sur le disque (storedName).
// Les routes valident d'abord (parseTrackMetadata) ; le schéma = 2e barrière.
const schema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX_LENGTH },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true, select: false },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },

    visibility: { type: String, enum: VISIBILITIES, default: "private" },

    // Infos musicales optionnelles (null = non renseigné)
    bpm: { type: Number, min: BPM_MIN, max: BPM_MAX, default: null },
    key: { type: String, enum: [...MUSICAL_KEYS, null], default: null },
    genre: { type: String, trim: true, maxlength: GENRE_MAX_LENGTH, default: null },
    tags: { type: [String], default: [] },

    // Amis avec qui la piste est partagée un par un
    sharedWith: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], default: [] },
  },
  { timestamps: true },
);

// Index : "mes pistes" triées par date, et "pistes publiques récentes" (Explorer)
schema.index({ ownerId: 1, createdAt: -1 });
schema.index({ visibility: 1, createdAt: -1 });

export const Track = mongoose.model("Track", schema);
