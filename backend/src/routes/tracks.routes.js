import { Router } from "express";
import mongoose from "mongoose";
import fsPromises from "node:fs/promises";
import path from "node:path";
import { Track } from "../models/Track.js";
import { User } from "../models/User.js";
import { auth, validId } from "../middlewares/auth.js";
import { UPLOADS, upload, removeUploadedFile } from "../middlewares/upload.js";
import { friendIdsOf } from "../services/friendships.js";
import { recordActivity, removeTrackActivities } from "../services/activity.js";
import { addedRecipients, isPublication } from "../rules/activity.js";
import {
  buildSearchFilter,
  canReadTrack,
  containsRegex,
  parsePagination,
  parseSearchQuery,
  parseTrackMetadata,
  sharedWithMeFilter,
  toTrackForViewer,
  validateShareTargets,
} from "../rules/tracks.js";

// Routes /api/tracks : toutes protégées par le JWT.
// Pas de try/catch : Express 5 envoie les erreurs async au gestionnaire central (app.js).
export const tracksRouter = Router();
tracksRouter.use(auth);

const trackId = validId("id", "Piste inconnue");

// Max d'auteurs dont le nom correspond à une recherche
const MAX_MATCHING_OWNERS = 50;

// Envoie une page de pistes : { items, page, limit, total, pages }.
// withOwner → ajoute le nom du propriétaire (populate).
async function sendPage(res, filter, query, viewerId, withOwner = false) {
  const { page, limit, skip } = parsePagination(query);

  let find = Track.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
  if (withOwner) find = find.populate("ownerId", "name");
  // les 2 requêtes en parallèle
  const [items, total] = await Promise.all([find.lean(), Track.countDocuments(filter)]);

  res.json({
    items: items.map((track) => toTrackForViewer(track, viewerId)),
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
}

// Ma bibliothèque (mes pistes uniquement)
tracksRouter.get("/", async (req, res) => {
  await sendPage(res, { ownerId: req.auth.sub }, req.query, req.auth.sub);
});

// "Récemment ajoutés" : pistes publiques de tout le monde, plus récentes d'abord
tracksRouter.get("/public", async (req, res) => {
  await sendPage(res, { visibility: "public" }, req.query, req.auth.sub, true);
});

// Recherche parmi les pistes que j'ai le droit d'écouter.
// query string → validation → auteurs dont le nom correspond → filtre MongoDB
tracksRouter.get("/search", async (req, res) => {
  const { value: criteria, errors } = parseSearchQuery(req.query);
  if (errors.length > 0) return res.status(400).json({ message: errors.join(". ") });

  const friendIds = await friendIdsOf(req.auth.sub);

  // chercher "alice" trouve aussi les pistes de l'utilisatrice Alice
  let ownerIds = [];
  if (criteria.q) {
    const owners = await User.find({ name: containsRegex(criteria.q) })
      .select("_id")
      .limit(MAX_MATCHING_OWNERS)
      .lean();
    ownerIds = owners.map((user) => user._id);
  }

  const filter = buildSearchFilter(criteria, req.auth.sub, { friendIds, ownerIds });
  await sendPage(res, filter, req.query, req.auth.sub, true);
});

// "Partagés avec moi" : pistes "friends" de mes amis + pistes partagées avec moi par nom
tracksRouter.get("/shared-with-me", async (req, res) => {
  const friendIds = await friendIdsOf(req.auth.sub);
  const filter = sharedWithMeFilter(req.auth.sub, friendIds);

  // pas d'ami → rien à chercher
  if (!filter) {
    const { page, limit } = parsePagination(req.query);
    return res.json({ items: [], page, limit, total: 0, pages: 1 });
  }
  await sendPage(res, filter, req.query, req.auth.sub, true);
});

// Upload : multipart → Multer (type, taille, écrit le fichier) → validation → MongoDB.
// Si quelque chose échoue après Multer, on efface le fichier (pas de fichier orphelin).
tracksRouter.post("/", upload.single("audio"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Fichier audio requis" });

  // titre vide → on garde le nom du fichier
  const { title, ...metadata } = req.body ?? {};
  const { value, errors } = parseTrackMetadata(title?.trim() ? { title, ...metadata } : metadata);

  if (errors.length > 0) {
    await removeUploadedFile(req.file.filename);
    return res.status(400).json({ message: errors.join(". ") });
  }

  let track;
  try {
    track = await Track.create({
      title: req.file.originalname,
      ...value,
      ownerId: req.auth.sub,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
  } catch (error) {
    await removeUploadedFile(req.file.filename);
    throw error; // → gestionnaire central
  }

  // piste publiée tout de suite → événement dans le fil des amis
  if (isPublication(undefined, track.visibility)) {
    await recordActivity({ actorId: req.auth.sub, type: "track_published", trackId: track._id });
  }
  res.status(201).json(toTrackForViewer(track, req.auth.sub));
});

// Modifier titre / visibilité / BPM... (propriétaire seulement)
tracksRouter.patch("/:id", trackId, async (req, res) => {
  const { value, errors } = parseTrackMetadata(req.body ?? {});
  if (errors.length > 0) return res.status(400).json({ message: errors.join(". ") });
  if (Object.keys(value).length === 0) {
    return res.status(400).json({ message: "Aucune modification fournie" });
  }

  // filtre { _id, ownerId } : la piste d'un autre → 404, comme si elle n'existait pas
  const track = await Track.findOne({ _id: req.params.id, ownerId: req.auth.sub });
  if (!track) return res.status(404).json({ message: "Piste inconnue" });

  const oldVisibility = track.visibility;
  track.set(value);
  await track.save();

  // passage à public/friends → événement "publiée"
  if (isPublication(oldVisibility, track.visibility)) {
    await recordActivity({ actorId: req.auth.sub, type: "track_published", trackId: track._id });
  }
  res.json(toTrackForViewer(track, req.auth.sub));
});

// Partage nominatif : remplace la liste complète des amis destinataires
// (liste vide = plus aucun partage)
tracksRouter.put("/:id/shares", trackId, async (req, res) => {
  // forme du corps : un tableau d'ids MongoDB
  const requested = req.body?.userIds;
  const isIdList =
    Array.isArray(requested) &&
    requested.every((id) => typeof id === "string" && mongoose.isValidObjectId(id));
  if (!isIdList) {
    return res.status(400).json({ message: "userIds doit être un tableau d'identifiants" });
  }

  // chaque destinataire doit être un ami confirmé
  const friendIds = await friendIdsOf(req.auth.sub);
  const { value: userIds, errors } = validateShareTargets(requested, req.auth.sub, friendIds);
  if (errors.length > 0) return res.status(400).json({ message: errors.join(". ") });

  const track = await Track.findOne({ _id: req.params.id, ownerId: req.auth.sub });
  if (!track) return res.status(404).json({ message: "Piste inconnue" });

  // on garde l'ancienne liste pour ne notifier que les nouveaux destinataires
  const recipients = addedRecipients([...track.sharedWith], userIds);
  track.sharedWith = userIds;
  await track.save();

  if (recipients.length > 0) {
    await recordActivity({ actorId: req.auth.sub, type: "track_shared", trackId: track._id, recipients });
  }
  res.json(toTrackForViewer(track, req.auth.sub));
});

// Arrêter le partage avec un ami précis
tracksRouter.delete(
  "/:id/shares/:userId",
  trackId,
  validId("userId", "Partage inconnu"),
  async (req, res) => {
    const track = await Track.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.auth.sub },
      { $pull: { sharedWith: req.params.userId } },
      { new: true },
    );
    if (!track) return res.status(404).json({ message: "Piste inconnue" });

    res.json(toTrackForViewer(track, req.auth.sub));
  },
);

// Écouter / télécharger le fichier audio.
// canReadTrack = LA règle d'accès (propriétaire, public, ami selon visibilité, partage).
// Pas le droit → 404 (on ne révèle pas que la piste existe)
tracksRouter.get("/:id/audio", trackId, async (req, res, next) => {
  const track = await Track.findById(req.params.id).select("+storedName");
  const friendIds = track ? await friendIdsOf(req.auth.sub) : [];

  if (!canReadTrack(track, req.auth.sub, friendIds)) {
    return res.status(404).json({ message: "Piste inconnue" });
  }

  res.type(track.mimeType);
  res.sendFile(path.join(UPLOADS, track.storedName), (error) => {
    if (error && !res.headersSent) next(error); // ex. fichier absent du disque
  });
});

// Supprimer : métadonnées + événements du fil + fichier sur le disque
tracksRouter.delete("/:id", trackId, async (req, res) => {
  const track = await Track.findOneAndDelete({ _id: req.params.id, ownerId: req.auth.sub })
    .select("+storedName");
  if (!track) return res.status(404).json({ message: "Piste inconnue" });

  await removeTrackActivities(track._id);

  const audioPath = path.join(UPLOADS, track.storedName);
  try {
    await fsPromises.unlink(audioPath);
  } catch (error) {
    // fichier orphelin : on le signale (log + 500) au lieu de l'ignorer
    console.error(`[tracks] Fichier audio non supprimé : ${audioPath}`, error);
    return res.status(500).json({ message: "Métadonnée supprimée, mais fichier audio non supprimé" });
  }

  res.status(204).end();
});
