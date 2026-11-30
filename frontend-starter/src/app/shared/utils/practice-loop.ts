// Outils du lecteur de travail : boucle A-B et vitesse. Fonctions pures → faciles à tester.

// Boucle A-B : a = début, b = fin (en secondes). null = repère pas encore placé.
export interface Loop {
  a: number | null;
  b: number | null;
}

export const NO_LOOP: Loop = { a: null, b: null };

// En dessous, une boucle n'a pas de sens (et sauterait sans arrêt)
export const MIN_LOOP_SECONDS = 0.5;

// Vitesse de lecture en % : 50 % = deux fois plus lent
export const SPEED_MIN = 50;
export const SPEED_MAX = 100;
export const SPEED_STEP = 5;

// 65.4 → "1:05"
export function formatTime(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return '–:––';
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

// Place le repère A ou B à `time`.
// - le temps est ramené entre 0 et la durée du morceau
// - si A se retrouve après B, on les échange (on ne bloque pas l'utilisateur)
// - boucle trop courte → on garde le repère qu'on vient de poser et on retire l'autre
export function setLoopPoint(loop: Loop, point: 'a' | 'b', time: number, duration: number): Loop {
  const clamped = Math.min(Math.max(time, 0), Number.isFinite(duration) ? duration : time);
  let next: Loop = { ...loop, [point]: clamped };

  if (next.a != null && next.b != null) {
    if (next.a > next.b) next = { a: next.b, b: next.a };
    if (next.b! - next.a! < MIN_LOOP_SECONDS) {
      next = point === 'a' ? { a: clamped, b: null } : { a: null, b: clamped };
    }
  }
  return next;
}

// La boucle tourne seulement quand A et B sont posés
export function isLoopActive(loop: Loop): boolean {
  return loop.a != null && loop.b != null;
}

// Appelé pendant la lecture : faut-il revenir en A ?
// → renvoie le temps où sauter, ou null si on continue normalement
export function loopJumpTarget(loop: Loop, time: number): number | null {
  if (!isLoopActive(loop)) return null;
  return time >= loop.b! ? loop.a! : null;
}

// Position en % sur la barre (pour dessiner A, B et la tête de lecture)
export function percentOf(time: number | null, duration: number): number {
  if (time == null || !Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(100, Math.max(0, (time / duration) * 100));
}
