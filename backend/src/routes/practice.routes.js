import { Router } from "express";
import { PracticeSession } from "../models/PracticeSession.js";
import { Track } from "../models/Track.js";
import { auth, validId } from "../middlewares/auth.js";
import { friendIdsOf } from "../services/friendships.js";
import { recordActivity, removePracticeActivity } from "../services/activity.js";
import { canReadTrack } from "../rules/tracks.js";
import { parseActivityQuery } from "../rules/activity.js";
import {
  nextPracticeCursor,
  parsePracticeInput,
  parseTimezoneOffset,
  practiceStats,
  toPracticeView,
} from "../rules/practice.js";

// Route /api/practice : journal de pratique (JWT obligatoire). Chacun ne voit que ses séances.
export const practiceRouter = Router();
practiceRouter.use(auth);

// Noter une séance sur une piste que je peux écouter
practiceRouter.post("/", async (req, res) => {
  const { value, errors } = parsePracticeInput(req.body);
  if (errors.length > 0) return res.status(400).json({ message: errors.join(". ") });

  // même règle d'accès que l'écoute : sinon 404, comme une piste qui n'existe pas
  const track = value.trackId ? await Track.findById(value.trackId).lean() : null;
  const friendIds = track ? await friendIdsOf(req.auth.sub) : [];
  if (!canReadTrack(track, req.auth.sub, friendIds)) {
    return res.status(404).json({ message: "Piste inconnue" });
  }

  const session = await PracticeSession.create({ ...value, userId: req.auth.sub, trackTitle: track.title });

  // partagée → événement dans le fil de mes amis (ceux qui peuvent lire la piste le verront)
  if (session.shared) {
    await recordActivity({
      actorId: req.auth.sub,
      type: "practice_logged",
      trackId: track._id,
      practiceId: session._id,
      minutes: session.minutes,
    });
  }

  res.status(201).json(toPracticeView(session));
});

// Mes séances, plus récentes d'abord, page par page (?limit=10&before=<date ISO>)
practiceRouter.get("/", async (req, res) => {
  const { value, errors } = parseActivityQuery(req.query); // mêmes paramètres que le fil
  if (errors.length > 0) return res.status(400).json({ message: errors.join(". ") });

  const filter = { userId: req.auth.sub };
  if (value.before) filter.practicedAt = { $lt: value.before };

  const sessions = await PracticeSession.find(filter).sort({ practicedAt: -1, _id: -1 }).limit(value.limit).lean();
  res.json({ items: sessions.map(toPracticeView), nextBefore: nextPracticeCursor(sessions, value.limit) });
});

// Statistiques : temps total, séries de jours, 7 derniers jours (?tz=<décalage navigateur>)
practiceRouter.get("/stats", async (req, res) => {
  const { value: tzOffset, error } = parseTimezoneOffset(req.query.tz);
  if (error) return res.status(400).json({ message: error });

  // seulement les 2 champs utiles : léger même avec beaucoup de séances
  const sessions = await PracticeSession.find({ userId: req.auth.sub }, { minutes: 1, practicedAt: 1 }).lean();
  res.json(practiceStats(sessions, new Date(), tzOffset));
});

// Supprimer une de MES séances (et son événement dans le fil)
practiceRouter.delete("/:id", validId("id", "Séance inconnue"), async (req, res) => {
  const session = await PracticeSession.findOneAndDelete({ _id: req.params.id, userId: req.auth.sub });
  if (!session) return res.status(404).json({ message: "Séance inconnue" });

  await removePracticeActivity(session._id);
  res.status(204).end();
});
