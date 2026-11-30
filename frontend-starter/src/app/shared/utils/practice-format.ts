// Affichage du journal de pratique. Fonctions pures.
import { PracticeSession } from '../models/practice.model';

// 25 → "25 min", 65 → "1 h 05", 120 → "2 h"
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}

// "2026-11-30" → "lun." (jour de la semaine, pour le graphique des 7 jours)
export function weekdayLabel(day: string): string {
  // midi UTC : le même jour dans tous les fuseaux
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' });
}

// Hauteur des barres en % de la plus haute (0 → barre vide)
export function barPercents(values: number[]): number[] {
  const max = Math.max(0, ...values);
  return values.map((value) => (max > 0 ? Math.round((value / max) * 100) : 0));
}

// "🔥 3 jours" / "1 jour" / "—"
export function streakLabel(days: number): string {
  if (days <= 0) return '—';
  return `${days} jour${days > 1 ? 's' : ''}`;
}

// Détails d'une séance : "69 BPM · vitesse 75 %"
export function sessionDetails(session: PracticeSession): string {
  const parts: string[] = [];
  if (session.bpm) parts.push(`${session.bpm} BPM`);
  if (session.speed && session.speed !== 100) parts.push(`vitesse ${session.speed} %`);
  return parts.join(' · ');
}

// Durée proposée par défaut : le temps passé depuis l'ouverture de la piste, au moins 1 min
export function elapsedMinutes(since: number, now = Date.now()): number {
  return Math.min(600, Math.max(1, Math.round((now - since) / 60000)));
}
