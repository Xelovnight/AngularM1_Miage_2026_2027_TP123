import jwt from "jsonwebtoken";
import mongoose from "mongoose";

// Le secret reste côté serveur, jamais dans Angular.
const SECRET = process.env.JWT_SECRET || "tp1-development-secret";

// JWT valable 2 h. sub ("subject") = id de l'utilisateur. Jamais le mot de passe.
export function token(user) {
  return jwt.sign({ sub: user.id, email: user.email }, SECRET, { expiresIn: "2h" });
}

// Protège une route : exige "Authorization: Bearer <token>".
// Si le token est valide → req.auth = son contenu (req.auth.sub = id utilisateur).
export function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentification requise" });
  }

  try {
    // vérifie la signature et la date d'expiration
    req.auth = jwt.verify(header.slice("Bearer ".length), SECRET);
    next();
  } catch (error) {
    console.warn("[auth] Token invalide ou expiré :", error.message);
    return res.status(401).json({ message: "Jeton invalide ou expiré" });
  }
}

// Une route /:param doit recevoir un id MongoDB valide.
// Sinon il ne peut correspondre à rien → 404 tout de suite, sans requête en base.
export function validId(param, message) {
  return (req, res, next) => {
    if (mongoose.isValidObjectId(req.params[param])) return next();
    res.status(404).json({ message });
  };
}
