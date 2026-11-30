// Gammes à travailler sur une piste, d'après sa tonalité. Fonctions pures.
// Les notes sont des numéros de 0 à 11 (C = 0, C# = 1 ... B = 11), comme les demi-tons.
import { NOTES } from '../models/track.model';

export interface Scale {
  id: string;
  name: string;
  intervals: number[]; // demi-tons depuis la fondamentale
}

// Tonalité majeure → gammes "claires" ; mineure → gammes du blues/rock
const MAJOR_SCALES: Scale[] = [
  { id: 'major-penta', name: 'Pentatonique majeure', intervals: [0, 2, 4, 7, 9] },
  { id: 'major', name: 'Gamme majeure', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'major-blues', name: 'Blues majeur', intervals: [0, 2, 3, 4, 7, 9] },
];
const MINOR_SCALES: Scale[] = [
  { id: 'minor-penta', name: 'Pentatonique mineure', intervals: [0, 3, 5, 7, 10] },
  { id: 'minor-blues', name: 'Gamme blues', intervals: [0, 3, 5, 6, 7, 10] },
  { id: 'natural-minor', name: 'Mineure naturelle', intervals: [0, 2, 3, 5, 7, 8, 10] },
];

// Nom des degrés : R = fondamentale, b3 = tierce mineure...
const DEGREES = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

// Accordage standard, de la corde grave (6e) à l'aiguë (1re) : E A D G B E
export const STANDARD_TUNING = [4, 9, 2, 7, 11, 4];
export const FRET_COUNT = 12;

export interface ParsedKey {
  root: number;
  minor: boolean;
  sharps: boolean; // écrire les altérations en # (Mi majeur : G#) ou en b (Fa majeur : Bb)
}

// Noms en dièses ; NOTES (liste de l'API) sert pour les bémols
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// Tonalités qui s'écrivent avec des dièses. Les autres (C, Am, F, Dm...) → bémols,
// ce qui donne aussi la "blue note" Eb en La blues, comme on la nomme d'habitude.
const SHARP_KEYS = ['G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'Em', 'Bm', 'F#m', 'C#m'];

// "Am" → { root: 9, minor: true }. Tonalité absente ou inconnue → null
export function parseKey(key: string | null | undefined): ParsedKey | null {
  const match = /^([A-G][#b]?)(m?)$/.exec(key?.trim() ?? '');
  if (!match) return null;
  const root = NOTES.indexOf(match[1]);
  return root < 0 ? null : { root, minor: match[2] === 'm', sharps: SHARP_KEYS.includes(match[0]) };
}

export function scalesFor(key: string | null | undefined): Scale[] {
  const parsed = parseKey(key);
  if (!parsed) return [];
  return parsed.minor ? MINOR_SCALES : MAJOR_SCALES;
}

// Numéro (0-11) → nom ; % 12 aussi sur les négatifs
export function noteName(note: number, sharps = false): string {
  return (sharps ? SHARP_NAMES : NOTES)[((note % 12) + 12) % 12];
}

// Am pentatonique → ['A', 'C', 'D', 'E', 'G']
export function scaleNotes(key: ParsedKey, scale: Scale): string[] {
  return scale.intervals.map((interval) => noteName(key.root + interval, key.sharps));
}

export interface FretNote {
  string: number; // 0 = corde grave (6e) ... 5 = aiguë (1re)
  fret: number; // 0 = corde à vide
  note: string;
  degree: string;
  root: boolean;
}

// Toutes les cases du manche (cases 0 à 12) qui appartiennent à la gamme
export function fretboardNotes(key: ParsedKey, scale: Scale, frets = FRET_COUNT): FretNote[] {
  const result: FretNote[] = [];
  STANDARD_TUNING.forEach((open, string) => {
    for (let fret = 0; fret <= frets; fret++) {
      const interval = (((open + fret - key.root) % 12) + 12) % 12;
      if (scale.intervals.includes(interval)) {
        result.push({ string, fret, note: noteName(open + fret, key.sharps), degree: DEGREES[interval], root: interval === 0 });
      }
    }
  });
  return result;
}
