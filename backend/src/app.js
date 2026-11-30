import express from "express";
import cors from "cors";
import multer from "multer";
import { UNSUPPORTED_FORMAT_MESSAGE } from "./middlewares/upload.js";
import { authRouter } from "./routes/auth.routes.js";
import { usersRouter } from "./routes/users.routes.js";
import { tracksRouter } from "./routes/tracks.routes.js";
import { friendsRouter } from "./routes/friends.routes.js";
import { activityRouter } from "./routes/activity.routes.js";
import { practiceRouter } from "./routes/practice.routes.js";

// Crée l'application Express SANS ouvrir de port :
// server.js l'ouvre pour de vrai, les tests utilisent la même application.
//
// Organisation : routes/ (HTTP) → rules/ (règles métier pures)
//                → services/ (requêtes réutilisées) → models/ (MongoDB)
export function createApp() {
  const app = express();

  // Log de chaque requête : méthode, URL, statut, durée (jamais le corps : mots de passe)
  app.use((req, res, next) => {
    const startedAt = Date.now();
    res.on("finish", () => {
      console.log(`[http] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt} ms)`);
    });
    next();
  });

  app.use(cors()); // autorise le frontend (localhost:4200) à appeler l'API
  app.use(express.json()); // corps JSON → req.body

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/api/auth", authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/tracks", tracksRouter);
  app.use("/api/friends", friendsRouter);
  app.use("/api/activity", activityRouter);
  app.use("/api/practice", practiceRouter);

  // Gestionnaire d'erreurs central.
  // Express 5 y envoie automatiquement les erreurs des routes async : pas besoin de try/catch.
  app.use((error, _req, res, next) => {
    console.error("[error]", error);

    if (error instanceof multer.MulterError || error.message === UNSUPPORTED_FORMAT_MESSAGE) {
      return res.status(400).json({ message: error.message }); // fichier refusé
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message }); // schéma Mongoose
    }
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Ressource inconnue" }); // id mal formé
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: "Cette relation existe déjà" }); // index unique
    }
    next(error); // erreur inattendue → 500
  });

  return app;
}
