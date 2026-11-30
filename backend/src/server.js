import mongoose from "mongoose";
import { createApp } from "./app.js";
import { User } from "./models/User.js";

// Port et URI MongoDB : dans backend/.env, jamais dans Angular.
const port = process.env.PORT || 3000;
const uri = process.env.MONGODB_URI;

if (!uri) throw new Error("MONGODB_URI manque dans backend/.env");

// Pas de base → on ne démarre pas l'API (l'erreur arrête le programme)
await mongoose.connect(uri);
console.log("[startup] Connecté à MongoDB");

// Compte de démonstration, créé au premier démarrage
const demoEmail = "demo@example.com";
if (!(await User.exists({ email: demoEmail }))) {
  await User.create({ name: "Demo", email: demoEmail, password: "Demo1234!" });
  console.log("[startup] Compte de démonstration créé");
}

const server = createApp().listen(port, () => {
  console.log(`Guitar Practice Cloud API : http://localhost:${port}/api/health`);
});

// ex. port déjà utilisé
server.on("error", (error) => {
  console.error(`[startup] Impossible d'écouter sur le port ${port}`, error);
});
