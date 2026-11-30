// Outils sur les identifiants MongoDB : ils arrivent en texte (JWT, URL)
// ou en ObjectId (base), parfois "peuplés" en objet { _id, name }.

// Identifiant en texte, quelle que soit sa forme.
export function idOf(value) {
  if (value == null) return undefined;
  return String(value._id ?? value);
}

// Compare deux identifiants.
export function sameId(a, b) {
  return a != null && b != null && idOf(a) === idOf(b);
}
