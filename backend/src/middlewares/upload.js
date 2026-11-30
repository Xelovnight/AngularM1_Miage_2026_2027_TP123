import multer from "multer";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

// Fichiers audio = sur le disque du serveur. MongoDB = seulement les métadonnées.
export const UPLOADS = path.resolve("data/uploads");
fs.mkdirSync(UPLOADS, { recursive: true });

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 Mo

export const UNSUPPORTED_FORMAT_MESSAGE = "Format audio non accepté";

// MP3, WAV, OGG, M4A
const ALLOWED_TYPES = new Set([
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/mp4",
  "audio/x-m4a",
]);

// Multer lit les requêtes multipart/form-data (formulaire avec fichier).
// diskStorage → écrit le fichier directement sur le disque,
// sous un nom aléatoire (pas de collision entre utilisateurs).
const storage = multer.diskStorage({
  destination: UPLOADS,
  filename: (_req, file, callback) => {
    callback(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase());
  },
});

// limits → refuse les fichiers trop gros
// fileFilter → refuse les formats non audio, avant l'écriture sur le disque
// defParamCharset utf8 → les noms de fichiers accentués restent lisibles
// (par défaut Multer lit en latin1 : "Ré.mp3" devenait "RÃ©.mp3")
export const upload = multer({
  storage,
  defParamCharset: "utf8",
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, callback) => {
    if (ALLOWED_TYPES.has(file.mimetype)) return callback(null, true);
    callback(new Error(UNSUPPORTED_FORMAT_MESSAGE));
  },
});

// Si la requête échoue après l'upload (métadonnées invalides...), on efface le fichier.
export async function removeUploadedFile(filename) {
  try {
    await fsPromises.unlink(path.join(UPLOADS, filename));
  } catch (error) {
    console.error(`[upload] Fichier ${filename} non supprimé`, error);
  }
}
