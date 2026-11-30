import { Router } from "express";
import { User } from "../models/User.js";
import { auth } from "../middlewares/auth.js";
import { parseUserSearch } from "../rules/friends.js";
import { containsRegex } from "../rules/tracks.js";

// Routes /api/users : profil de l'utilisateur connecté + recherche (JWT obligatoire)
export const usersRouter = Router();
usersRouter.use(auth);

// Chercher quelqu'un à inviter : nom qui contient q, ou email exact.
// Réponse = id + nom seulement (on ne divulgue pas les emails). Moi exclu.
usersRouter.get("/search", async (req, res) => {
  const { q, error } = parseUserSearch(req.query.q);
  if (error) return res.status(400).json({ message: error });

  const users = await User.find({
    _id: { $ne: req.auth.sub },
    $or: [{ name: containsRegex(q) }, { email: q.toLowerCase() }],
  })
    .select("name")
    .sort({ name: 1 })
    .limit(10)
    .lean();

  res.json(users.map((user) => ({ id: String(user._id), name: user.name })));
});

// Mon profil. req.auth.sub = mon id, mis par le middleware auth à partir du JWT.
usersRouter.get("/me", async (req, res) => {
  const user = await User.findById(req.auth.sub);
  if (!user) return res.status(404).json({ message: "Utilisateur inconnu" });

  res.json(user.toPublic());
});

// Modifier mon nom (seul champ modifiable). runValidators → vérifie le schéma.
usersRouter.put("/me", async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.auth.sub,
    { $set: { name: req.body?.name } },
    { new: true, runValidators: true },
  );
  if (!user) return res.status(404).json({ message: "Utilisateur inconnu" });

  res.json(user.toPublic());
});
