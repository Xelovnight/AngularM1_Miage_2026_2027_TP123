import { Router } from "express";
import { Activity } from "../models/Activity.js";
import { Track } from "../models/Track.js";
import { auth } from "../middlewares/auth.js";
import { friendIdsOf } from "../services/friendships.js";
import {
  activityCandidatesFilter,
  isActivityVisible,
  nextActivityCursor,
  parseActivityQuery,
  toActivityView,
} from "../rules/activity.js";

// Route /api/activity : fil d'activité de mes amis (JWT obligatoire)
export const activityRouter = Router();
activityRouter.use(auth);

// Plus récent d'abord, page par page avec le curseur "before" (date du dernier événement vu).
// Étapes : validation → mes amis actuels → événements candidats
//          → leurs pistes (1 seule requête) → on revérifie l'accès à chaque piste
activityRouter.get("/", async (req, res) => {
  const { value, errors } = parseActivityQuery(req.query);
  if (errors.length > 0) return res.status(400).json({ message: errors.join(". ") });

  const friendIds = await friendIdsOf(req.auth.sub);
  const filter = activityCandidatesFilter(req.auth.sub, friendIds, value.before);
  if (!filter) return res.json({ items: [], nextBefore: null }); // pas d'ami

  const scanned = await Activity.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(value.limit)
    .populate("actorId", "name")
    .lean();

  // toutes les pistes concernées en une requête, rangées par id
  const trackIds = [...new Set(scanned.filter((a) => a.trackId).map((a) => String(a.trackId)))];
  const tracks = trackIds.length > 0 ? await Track.find({ _id: { $in: trackIds } }).lean() : [];
  const tracksById = new Map(tracks.map((track) => [String(track._id), track]));

  // un événement n'est montré que si la piste est TOUJOURS accessible
  // (ex. piste repassée en privé depuis → l'événement disparaît)
  const items = [];
  for (const activity of scanned) {
    const track = activity.trackId ? (tracksById.get(String(activity.trackId)) ?? null) : null;
    if (isActivityVisible(activity, track, req.auth.sub, friendIds)) {
      items.push(toActivityView(activity, track, req.auth.sub));
    }
  }

  res.json({ items, nextBefore: nextActivityCursor(scanned, value.limit) });
});
