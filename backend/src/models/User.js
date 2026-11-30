import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Schéma = forme d'un document + règles de validation.
// timestamps → createdAt et updatedAt ajoutés automatiquement.
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false → jamais renvoyé par défaut dans les requêtes
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

// "password" n'est pas stocké : on le garde en mémoire le temps de le hacher
schema.virtual("password").set(function (value) {
  this._plainPassword = value;
});

// Avant d'enregistrer un nouvel utilisateur : mot de passe → hash bcrypt (irréversible)
schema.pre("validate", async function () {
  if (this.isNew && this._plainPassword) {
    this.passwordHash = await bcrypt.hash(this._plainPassword, 10);
  }
});

schema.methods.verifyPassword = function (value) {
  return bcrypt.compare(value, this.passwordHash);
};

// Ce qu'une réponse HTTP a le droit de montrer (pas le hash)
schema.methods.toPublic = function () {
  return { id: this.id, name: this.name, email: this.email, createdAt: this.createdAt };
};

export const User = mongoose.model("User", schema);
