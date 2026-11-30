// Forme d'onde du lecteur de travail. Fonctions pures → testables sans canvas ni Web Audio.
import { Loop, MIN_LOOP_SECONDS } from './practice-loop';

export const WAVEFORM_BARS = 240; // nombre de barres dessinées
export const DRAG_THRESHOLD_PX = 5; // en dessous : simple clic, au-dessus : glisser

// Résume des millions d'échantillons en `bars` valeurs entre 0 et 1 :
// pour chaque tranche, le pic (valeur absolue max), puis tout est ramené au plus grand pic.
export function computePeaks(samples: Float32Array, bars = WAVEFORM_BARS): number[] {
  if (samples.length === 0 || bars <= 0) return [];
  const size = Math.max(1, Math.floor(samples.length / bars));
  const peaks: number[] = [];
  for (let start = 0; start < samples.length && peaks.length < bars; start += size) {
    let max = 0;
    const end = Math.min(start + size, samples.length);
    for (let i = start; i < end; i++) {
      const value = Math.abs(samples[i]);
      if (value > max) max = value;
    }
    peaks.push(max);
  }
  const highest = Math.max(...peaks);
  return highest > 0 ? peaks.map((peak) => peak / highest) : peaks; // silence complet → tout à 0
}

// Position horizontale (px) → temps dans le morceau (s)
export function timeAtX(x: number, width: number, duration: number): number {
  if (width <= 0 || !Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(1, Math.max(0, x / width)) * duration;
}

export type WaveformAction = { kind: 'seek'; time: number } | { kind: 'loop'; loop: Loop };

// Geste sur la forme d'onde :
// - clic (ou tout petit mouvement) → aller à cet endroit
// - glisser → boucle A-B entre le début et la fin du geste (dans n'importe quel sens)
export function pointerAction(startX: number, endX: number, width: number, duration: number): WaveformAction {
  const start = timeAtX(startX, width, duration);
  const end = timeAtX(endX, width, duration);
  if (Math.abs(endX - startX) < DRAG_THRESHOLD_PX || Math.abs(end - start) < MIN_LOOP_SECONDS) {
    return { kind: 'seek', time: end };
  }
  return { kind: 'loop', loop: { a: Math.min(start, end), b: Math.max(start, end) } };
}
