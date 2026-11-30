// Règles métier des pistes = fonctions pures (ni Express ni MongoDB).
// Les routes les appellent, les tests les vérifient sans base de données.
import { idOf, sameId } from "./ids.js";

export const VISIBILITIES = ["private", "friends", "public"];

// 12 notes en majeur, puis les mêmes en mineur ("Am", "C#m"...)
const NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const MUSICAL_KEYS = [...NOTES, ...NOTES.map((note) => `${note}m`)];

export const BPM_MIN = 20;
export const BPM_MAX = 300;
export const TITLE_MAX_LENGTH = 120;
export const GENRE_MAX_LENGTH = 40;
export const TAG_MAX_LENGTH = 30;
export const TAGS_MAX_COUNT = 10;

const isValidBpm = (bpm) => Number.isInteger(bpm) && bpm >= BPM_MIN && bpm <= BPM_MAX;

// "" ou null = l'utilisateur vide le champ
const isBlank = (value) => value === null || String(value).trim() === "";

// ---------------------------------------------------------------------------
// Accès
// ---------------------------------------------------------------------------

export function isTrackOwner(track, userId) {
  return sameId(track.ownerId, userId);
}

// Qui peut écouter une piste ?
// propriétaire → toujours / publique → tout le monde
// sinon il faut être ami du propriétaire : piste "amis", ou partagée avec moi
export function canReadTrack(track, userId, friendIds = []) {
  if (!track || !userId) return false;
  if (isTrackOwner(track, userId)) return true;
  if (track.visibility === "public") return true;

  const isFriend = friendIds.some((id) => sameId(id, track.ownerId));
  if (!isFriend) return false;
  if (track.visibility === "friends") return true;

  return (track.sharedWith || []).some((id) => sameId(id, userId));
}

// ---------------------------------------------------------------------------
// Validation des métadonnées (upload et modification)
// ---------------------------------------------------------------------------

// "Blues, lent, blues" ou ["Blues"] → ["blues", "lent"]
export function parseTags(input) {
  const raw = Array.isArray(input) ? input : String(input ?? "").split(",");
  const tags = raw.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean);
  return [...new Set(tags)];
}

// Ne valide que les champs envoyés → sert à la création ET au PATCH.
// Retourne { value, errors } : value = champs propres, errors = messages.
export function parseTrackMetadata(input = {}) {
  const value = {};
  const errors = [];

  if (input.title !== undefined) {
    const title = String(input.title).trim();
    if (!title) errors.push("Le titre ne peut pas être vide");
    else if (title.length > TITLE_MAX_LENGTH)
      errors.push(`Le titre dépasse ${TITLE_MAX_LENGTH} caractères`);
    else value.title = title;
  }

  if (input.visibility !== undefined) {
    if (VISIBILITIES.includes(input.visibility)) value.visibility = input.visibility;
    else errors.push("Visibilité inconnue (private, friends ou public)");
  }

  if (input.bpm !== undefined) {
    if (isBlank(input.bpm)) value.bpm = null;
    else if (isValidBpm(Number(input.bpm))) value.bpm = Number(input.bpm);
    else errors.push(`Le BPM doit être un entier entre ${BPM_MIN} et ${BPM_MAX}`);
  }

  if (input.key !== undefined) {
    if (isBlank(input.key)) value.key = null;
    else if (MUSICAL_KEYS.includes(input.key)) value.key = input.key;
    else errors.push("Tonalité inconnue");
  }

  if (input.genre !== undefined) {
    const genre = isBlank(input.genre) ? null : String(input.genre).trim();
    if (genre && genre.length > GENRE_MAX_LENGTH)
      errors.push(`Le genre dépasse ${GENRE_MAX_LENGTH} caractères`);
    else value.genre = genre;
  }

  if (input.tags !== undefined) {
    const tags = parseTags(input.tags);
    if (tags.length > TAGS_MAX_COUNT) errors.push(`${TAGS_MAX_COUNT} tags maximum`);
    else if (tags.some((tag) => tag.length > TAG_MAX_LENGTH))
      errors.push(`Un tag dépasse ${TAG_MAX_LENGTH} caractères`);
    else value.tags = tags;
  }

  return { value, errors };
}

// ?page=2&limit=5 → nombres bornés (limite max 20)
export function parsePagination(query = {}, defaultLimit = 5) {
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limit = Math.min(20, Math.max(1, Math.floor(Number(query.limit)) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

// ---------------------------------------------------------------------------
// Format envoyé au frontend
// ---------------------------------------------------------------------------

// Jamais storedName (nom du fichier sur le disque) ni sharedWith ici.
// ownerName seulement si ownerId a été "peuplé" avec le nom.
export function toPublicTrack(track) {
  const owner = track.ownerId;
  const ownerName = owner && typeof owner === "object" ? owner.name : undefined;

  return {
    id: idOf(track._id),
    ownerId: idOf(owner),
    ...(ownerName !== undefined ? { ownerName } : {}),
    title: track.title,
    originalName: track.originalName,
    mimeType: track.mimeType,
    size: track.size,
    createdAt: track.createdAt,
    visibility: track.visibility ?? "private",
    bpm: track.bpm ?? null,
    key: track.key ?? null,
    genre: track.genre ?? null,
    tags: track.tags ? [...track.tags] : [],
  };
}

// Même piste, vue par quelqu'un :
// - le propriétaire voit à qui il l'a partagée (sharedWith)
// - les autres savent seulement si elle leur est partagée (sharedWithMe)
export function toTrackForViewer(track, viewerId) {
  const view = toPublicTrack(track);
  const sharedWith = (track.sharedWith || []).map(idOf);
  if (isTrackOwner(track, viewerId)) return { ...view, sharedWith };
  return { ...view, sharedWithMe: sharedWith.includes(String(viewerId)) };
}

// ---------------------------------------------------------------------------
// Recherche
// ---------------------------------------------------------------------------

export const SEARCH_SCOPES = ["all", "public", "mine"];
export const SEARCH_QUERY_MAX_LENGTH = 100;

// "a.b*" doit chercher le texte tel quel, pas une regex
// (et évite d'envoyer une regex coûteuse à MongoDB)
export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// "contient ce texte", sans tenir compte des majuscules
export function containsRegex(text) {
  return new RegExp(escapeRegex(text), "i");
}

// Valide la query string de /tracks/search.
// Un paramètre répété (?q=a&q=b) arrive en tableau → refusé.
export function parseSearchQuery(query = {}) {
  const value = { scope: "all" };
  const errors = [];

  // texte nettoyé, ou undefined si absent / vide
  const read = (name) => {
    const raw = query[name];
    if (raw === undefined) return undefined;
    if (typeof raw !== "string") {
      errors.push(`Paramètre ${name} invalide`);
      return undefined;
    }
    return raw.trim() || undefined;
  };

  const q = read("q");
  if (q !== undefined) {
    if (q.length > SEARCH_QUERY_MAX_LENGTH)
      errors.push(`La recherche dépasse ${SEARCH_QUERY_MAX_LENGTH} caractères`);
    else value.q = q;
  }

  const scope = read("scope");
  if (scope !== undefined) {
    if (SEARCH_SCOPES.includes(scope)) value.scope = scope;
    else errors.push("Périmètre inconnu (all, public ou mine)");
  }

  const genre = read("genre");
  if (genre !== undefined) {
    if (genre.length > GENRE_MAX_LENGTH)
      errors.push(`Le genre dépasse ${GENRE_MAX_LENGTH} caractères`);
    else value.genre = genre;
  }

  const key = read("key");
  if (key !== undefined) {
    if (MUSICAL_KEYS.includes(key)) value.key = key;
    else errors.push("Tonalité inconnue");
  }

  for (const name of ["bpmMin", "bpmMax"]) {
    const raw = read(name);
    if (raw === undefined) continue;
    if (isValidBpm(Number(raw))) value[name] = Number(raw);
    else errors.push(`${name} doit être un entier entre ${BPM_MIN} et ${BPM_MAX}`);
  }
  if (value.bpmMin > value.bpmMax) {
    errors.push("bpmMin doit être inférieur ou égal à bpmMax");
  }

  return { value, errors };
}

// canReadTrack traduit en filtre MongoDB (un test vérifie qu'ils disent pareil)
export function readableTracksFilter(userId, friendIds = []) {
  const clauses = [{ ownerId: userId }, { visibility: "public" }];
  if (friendIds.length > 0) {
    clauses.push(
      { visibility: "friends", ownerId: { $in: friendIds } },
      { sharedWith: userId, ownerId: { $in: friendIds } },
    );
  }
  return { $or: clauses };
}

// Filtre MongoDB d'une recherche (critères déjà validés).
// Tous les critères s'additionnent (ET) ; on reste toujours dans les pistes lisibles.
// ownerIds = auteurs dont le nom contient q (trouvés avant par la route).
export function buildSearchFilter(criteria, userId, { friendIds = [], ownerIds = [] } = {}) {
  const conditions = [];

  if (criteria.scope === "mine") conditions.push({ ownerId: userId });
  else if (criteria.scope === "public") conditions.push({ visibility: "public" });
  else conditions.push(readableTracksFilter(userId, friendIds));

  // q : titre, tags, genre, nom du fichier ou nom de l'auteur
  if (criteria.q) {
    const regex = containsRegex(criteria.q);
    const textClauses = [{ title: regex }, { tags: regex }, { genre: regex }, { originalName: regex }];
    if (ownerIds.length > 0) textClauses.push({ ownerId: { $in: ownerIds } });
    conditions.push({ $or: textClauses });
  }

  // genre : égalité exacte (mais sans tenir compte des majuscules)
  if (criteria.genre) {
    conditions.push({ genre: new RegExp(`^${escapeRegex(criteria.genre)}$`, "i") });
  }
  if (criteria.key) conditions.push({ key: criteria.key });

  // BPM : intervalle, bornes optionnelles
  if (criteria.bpmMin !== undefined || criteria.bpmMax !== undefined) {
    const bpm = {};
    if (criteria.bpmMin !== undefined) bpm.$gte = criteria.bpmMin;
    if (criteria.bpmMax !== undefined) bpm.$lte = criteria.bpmMax;
    conditions.push({ bpm });
  }

  return conditions.length === 1 ? conditions[0] : { $and: conditions };
}

// ---------------------------------------------------------------------------
// Partage nominatif
// ---------------------------------------------------------------------------

export const SHARES_MAX_COUNT = 50;

// Liste complète des destinataires d'une piste : que des amis, pas soi-même.
export function validateShareTargets(userIds, ownerId, friendIds = []) {
  if (!Array.isArray(userIds) || userIds.some((id) => typeof id !== "string")) {
    return { value: [], errors: ["userIds doit être un tableau d'identifiants"] };
  }

  const unique = [...new Set(userIds)];
  const friends = new Set(friendIds.map(idOf));
  const errors = [];

  if (unique.length > SHARES_MAX_COUNT) {
    errors.push(`${SHARES_MAX_COUNT} partages maximum par piste`);
  }
  if (unique.some((id) => sameId(id, ownerId))) {
    errors.push("Impossible de partager une piste avec soi-même");
  }
  if (unique.some((id) => !sameId(id, ownerId) && !friends.has(id))) {
    errors.push("Une piste ne peut être partagée qu'avec vos amis");
  }

  return { value: errors.length ? [] : unique, errors };
}

// Page "Partagés avec moi" : pistes de mes amis, en "amis" ou partagées avec moi.
// null si pas d'amis → pas besoin d'interroger la base.
export function sharedWithMeFilter(userId, friendIds = []) {
  if (friendIds.length === 0) return null;
  return {
    ownerId: { $in: friendIds },
    $or: [{ visibility: "friends" }, { sharedWith: userId }],
  };
}
