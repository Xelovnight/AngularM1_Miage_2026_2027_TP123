// Calculs du métronome. Fonctions pures → testables sans Web Audio.
import { BPM_MAX, BPM_MIN } from '../models/track.model';

export const DEFAULT_BPM = 90; // piste sans BPM renseigné
export const BEATS_PER_BAR = 4; // mesure à 4 temps

// BPM de départ : celui de la piste s'il existe
export function startingBpm(trackBpm: number | null | undefined): number {
  return trackBpm ? clampBpm(trackBpm) : DEFAULT_BPM;
}

export function clampBpm(bpm: number): number {
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
}

// Morceau ralenti à 75 % → le métronome doit suivre : 92 BPM × 0,75 = 69 BPM
export function effectiveBpm(bpm: number, speedPercent: number): number {
  return Math.max(1, Math.round((bpm * speedPercent) / 100));
}

// Écart entre deux clics, en secondes
export function secondsPerBeat(bpm: number): number {
  return 60 / bpm;
}

// 0 → 1 → 2 → 3 → 0 ...
export function nextBeat(beat: number): number {
  return (beat + 1) % BEATS_PER_BAR;
}
