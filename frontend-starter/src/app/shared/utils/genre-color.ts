// Couleur de la « pédale » selon le genre de la piste (comme les vraies pédales d'effet).
// Le genre est libre côté utilisateur : on reconnaît des mots-clés, sinon couleur neutre.

export const DEFAULT_PEDAL_COLOR = '#b8b2a7'; // gris métal

// L'ordre compte : "blues rock" → blues (premier mot-clé trouvé dans cette liste)
const GENRE_COLORS: [keyword: string, color: string][] = [
  ['blues', '#e7b43a'], // jaune
  ['funk', '#4fa3d9'], // bleu
  ['jazz', '#9b7fd4'], // violet
  ['metal', '#8a9099'], // acier
  ['rock', '#e0625e'], // rouge (assez clair pour le texte noir)
  ['reggae', '#4cbf7a'], // vert
  ['soul', '#e08a3c'], // orange
  ['pop', '#e86fa6'], // rose
  ['country', '#c79a5b'], // bois
];

// "Électro-Funk" → "electro-funk" (minuscules, sans accents)
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function genreColor(genre: string | null | undefined): string {
  if (!genre) return DEFAULT_PEDAL_COLOR;
  const value = normalize(genre);
  return GENRE_COLORS.find(([keyword]) => value.includes(keyword))?.[1] ?? DEFAULT_PEDAL_COLOR;
}
