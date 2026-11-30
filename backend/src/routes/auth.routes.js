import { Router } from "express";
import { User } from "../models/User.js";
import { token } from "../middlewares/auth.js";

// Routes /api/auth : publiques (pas encore de JWT à ce moment-là)
export const authRouter = Router();

// Inscription → crée le compte et renvoie directement un JWT (connecté tout de suite)
authRouter.post("/register", async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password || password.length < 8) {
    return res.status(400).json({ message: "Nom, email et mot de passe de 8 caractères requis" });
  }
  if (await User.exists({ email: String(email).toLowerCase() })) {
    return res.status(409).json({ message: "Email déjà utilisé" });
  }

  // le mot de passe est haché par le hook du schéma (models/User.js)
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: token(user), user: user.toPublic() });
});

// Connexion : email + mot de passe → JWT
authRouter.post("/login", async (req, res) => {
  const email = String(req.body?.email || "").toLowerCase();

  // passwordHash est caché par défaut → "+passwordHash" pour le récupérer
  const user = await User.findOne({ email }).select("+passwordHash");

  // même message si l'email ou le mot de passe est faux (on ne dit pas lequel)
  if (!user || !(await user.verifyPassword(req.body?.password || ""))) {
    console.warn(`[auth] Connexion refusée pour ${email}`);
    return res.status(401).json({ message: "Identifiants incorrects" });
  }

  res.json({ token: token(user), user: user.toPublic() });
});
