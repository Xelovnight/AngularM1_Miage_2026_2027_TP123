// Journal de pratique : mes séances de travail sur des pistes

// Une séance renvoyée par l'API
export interface PracticeSession {
  id: string;
  trackId: string;
  trackTitle: string; // recopié : reste lisible même si la piste disparaît
  minutes: number;
  bpm: number | null; // tempo travaillé
  speed: number | null; // vitesse du lecteur en %
  note: string;
  shared: boolean; // publiée dans le fil de mes amis ?
  practicedAt: string;
}

// Corps de POST /api/practice
export interface NewPracticeSession {
  trackId: string;
  minutes: number;
  bpm?: number | null;
  speed?: number | null;
  note?: string;
  shared?: boolean;
}

// GET /api/practice : une page de séances + curseur de la suivante (null = fin)
export interface PracticeJournal {
  items: PracticeSession[];
  nextBefore: string | null;
}

// GET /api/practice/stats
export interface PracticeStats {
  totalMinutes: number;
  sessionCount: number;
  currentStreak: number;
  longestStreak: number;
  practicedToday: boolean;
  last7Days: { day: string; minutes: number }[];
}

export const PRACTICE_MINUTES_MIN = 1;
export const PRACTICE_MINUTES_MAX = 600;
export const PRACTICE_NOTE_MAX_LENGTH = 300;
