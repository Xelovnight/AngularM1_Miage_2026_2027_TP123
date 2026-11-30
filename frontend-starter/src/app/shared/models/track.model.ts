// 3 niveaux de visibilité, du plus fermé au plus ouvert
export type Visibility = 'private' | 'friends' | 'public';

// Une piste renvoyée par l'API (métadonnées, pas le fichier audio)
export interface Track {
  id: string;
  ownerId?: string;
  ownerName?: string; // seulement dans les listes qui affichent l'auteur
  title: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  visibility?: Visibility;
  bpm?: number | null;
  key?: string | null;
  genre?: string | null;
  tags?: string[];
  sharedWith?: string[]; // propriétaire seulement : amis destinataires du partage
  sharedWithMe?: boolean; // les autres seulement : partagée avec moi nommément ?
}

// Champs modifiables : envoyés à l'upload ou au PATCH
export interface TrackMetadata {
  title?: string;
  visibility?: Visibility;
  bpm?: number | null;
  key?: string | null;
  genre?: string | null;
  tags?: string[];
}

export const VISIBILITY_OPTIONS: { value: Visibility; label: string; icon: string }[] = [
  { value: 'private', label: 'Privé', icon: '🔒' },
  { value: 'friends', label: 'Amis', icon: '👥' },
  { value: 'public', label: 'Public', icon: '🌐' },
];

// Même liste que le backend : 12 notes majeures puis mineures ("Am"...)
export const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const MUSICAL_KEYS = [...NOTES, ...NOTES.map((note) => `${note}m`)];

export const BPM_MIN = 20;
export const BPM_MAX = 300;

// Où chercher : tout ce que je peux écouter / public / mes pistes
export type SearchScope = 'all' | 'public' | 'mine';

// Critères de GET /api/tracks/search (les champs vides ne sont pas envoyés)
export interface TrackSearchCriteria {
  q?: string;
  scope?: SearchScope;
  genre?: string;
  key?: string;
  bpmMin?: number;
  bpmMax?: number;
}

export const SEARCH_SCOPE_OPTIONS: { value: SearchScope; label: string }[] = [
  { value: 'all', label: 'Tout ce que je peux écouter' },
  { value: 'public', label: 'Pistes publiques' },
  { value: 'mine', label: 'Mes pistes' },
];
